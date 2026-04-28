import { Router, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { requireAuth, getAuthUser } from '../auth.js'
import { ensureUserAchievement, getAchievementIdByCode, nowIso } from '../repo.js'

const router = Router()

function toDateKey(iso: string): string {
  return iso.slice(0, 10)
}

function computeStreak(days: Set<string>, todayKey: string): number {
  let streak = 0
  const today = new Date(`${todayKey}T00:00:00.000Z`)
  for (let i = 0; i < 365; i += 1) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() - i)
    const key = d.toISOString().slice(0, 10)
    if (days.has(key)) streak += 1
    else break
  }
  return streak
}

router.get('/overview', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const rows = db
    .prepare(
      `
        SELECT created_at as ts, spent_ms as spentMs FROM practice_attempts WHERE user_id = ?
        UNION ALL
        SELECT updated_at as ts, spent_ms as spentMs FROM lesson_progress WHERE user_id = ?
        ORDER BY ts DESC
        LIMIT 500
      `,
    )
    .all(user.id, user.id) as Array<{ ts: string; spentMs: number }>

  const days = new Set<string>()
  let todaySpentMs = 0
  const todayKey = toDateKey(nowIso())

  for (const r of rows) {
    const k = toDateKey(r.ts)
    days.add(k)
    if (k === todayKey) todaySpentMs += Number(r.spentMs ?? 0)
  }

  const streak = computeStreak(days, todayKey)

  const lastCourse = db
    .prepare(
      `
        SELECT c.id, c.title
        FROM enrollments e
        JOIN courses c ON c.id = e.course_id
        WHERE e.user_id = ?
        ORDER BY e.last_active_at DESC
        LIMIT 1
      `,
    )
    .get(user.id) as { id: string; title: string } | undefined

  res.status(200).json({
    data: {
      streakDays: streak,
      todayMinutes: Math.round(todaySpentMs / 60000),
      lastActiveCourse: lastCourse ? { id: lastCourse.id, title: lastCourse.title } : null,
    },
  })
})

router.get('/calendar', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 30)
  const sinceIso = since.toISOString()

  const rows = db
    .prepare(
      `
        SELECT ts, spentMs FROM (
          SELECT created_at as ts, spent_ms as spentMs FROM practice_attempts WHERE user_id = ? AND created_at >= ?
          UNION ALL
          SELECT updated_at as ts, spent_ms as spentMs FROM lesson_progress WHERE user_id = ? AND updated_at >= ?
        )
      `,
    )
    .all(user.id, sinceIso, user.id, sinceIso) as Array<{ ts: string; spentMs: number }>

  const byDay = new Map<string, number>()
  for (const r of rows) {
    const k = toDateKey(r.ts)
    byDay.set(k, (byDay.get(k) ?? 0) + Number(r.spentMs ?? 0))
  }

  const days: Array<{ date: string; minutes: number }> = []
  for (let i = 30; i >= 0; i -= 1) {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() - i)
    const key = d.toISOString().slice(0, 10)
    const ms = byDay.get(key) ?? 0
    days.push({ date: key, minutes: Math.round(ms / 60000) })
  }

  res.status(200).json({ data: { days } })
})

router.get('/skills', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const rows = db
    .prepare(
      `
        SELECT mode, is_correct
        FROM practice_attempts
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 300
      `,
    )
    .all(user.id) as Array<{ mode: string; is_correct: number }>

  const modes = ['word', 'grammar', 'listening', 'speaking'] as const
  const stats = new Map<string, { total: number; correct: number }>()
  for (const m of modes) stats.set(m, { total: 0, correct: 0 })
  for (const r of rows) {
    const s = stats.get(r.mode)
    if (!s) continue
    s.total += 1
    if (r.is_correct === 1) s.correct += 1
  }

  const skill = (mode: string) => {
    const s = stats.get(mode) ?? { total: 0, correct: 0 }
    const rate = s.total ? s.correct / s.total : 0
    return { total: s.total, correct: s.correct, accuracy: Number(rate.toFixed(3)) }
  }

  res.status(200).json({
    data: {
      vocab: skill('word'),
      grammar: skill('grammar'),
      listening: skill('listening'),
      speaking: skill('speaking'),
    },
  })
})

router.get('/review', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const rows = db
    .prepare(
      `
        SELECT p.id, p.mode, p.prompt, a.created_at
        FROM practice_attempts a
        JOIN practice_items p ON p.id = a.practice_item_id
        WHERE a.user_id = ? AND a.is_correct = 0
        ORDER BY a.created_at DESC
        LIMIT 12
      `,
    )
    .all(user.id) as Array<{ id: string; mode: string; prompt: string; created_at: string }>

  res.status(200).json({
    data: {
      items: rows.map((r) => ({ id: r.id, mode: r.mode, prompt: r.prompt, lastWrongAt: r.created_at })),
    },
  })
})

router.post('/lesson', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const lessonId = String(req.body?.lessonId ?? '')
  const status = String(req.body?.status ?? 'started')
  const spentMs = Number(req.body?.spentMs ?? 0)

  if (!lessonId) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'lessonId 必填' } })
    return
  }
  if (status !== 'started' && status !== 'completed') {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'status 仅支持 started/completed' } })
    return
  }

  const lesson = db
    .prepare('SELECT id, course_id FROM lessons WHERE id = ?')
    .get(lessonId) as { id: string; course_id: string } | undefined
  if (!lesson) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '课时不存在' } })
    return
  }

  const t = nowIso()
  const upsertId = `${user.id}:${lessonId}`

  db.prepare(
    `
      INSERT INTO lesson_progress (id, user_id, lesson_id, status, spent_ms, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, lesson_id) DO UPDATE SET
        status = excluded.status,
        spent_ms = lesson_progress.spent_ms + excluded.spent_ms,
        updated_at = excluded.updated_at
    `,
  ).run(upsertId, user.id, lessonId, status, Number.isFinite(spentMs) ? spentMs : 0, t)

  const enrollmentId = `${user.id}:${lesson.course_id}`
  db.prepare(
    `
      INSERT INTO enrollments (id, user_id, course_id, started_at, last_active_at, completion_rate)
      VALUES (?, ?, ?, ?, ?, 0)
      ON CONFLICT(user_id, course_id) DO UPDATE SET
        last_active_at = excluded.last_active_at
    `,
  ).run(enrollmentId, user.id, lesson.course_id, t, t)

  if (status === 'completed') {
    const achId = getAchievementIdByCode('FIRST_LESSON')
    if (achId) ensureUserAchievement(user.id, achId, t)
  }

  res.status(200).json({ data: { ok: true } })
})

export default router

