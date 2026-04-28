import { Router, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { requireAuth, getAuthUser } from '../auth.js'
import { nowIso } from '../repo.js'

const router = Router()

function parseMode(v: unknown): 'word' | 'grammar' | 'speaking' | 'listening' | null {
  if (v === 'word' || v === 'grammar' || v === 'speaking' || v === 'listening') return v
  return null
}

router.get('/next', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const mode = parseMode(req.query.mode)
  const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined
  const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : undefined

  if (!mode) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'mode 参数不正确' } })
    return
  }

  const lessonIds: string[] = []
  if (lessonId) {
    lessonIds.push(lessonId)
  } else if (courseId) {
    const rows = db
      .prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY order_index ASC')
      .all(courseId) as Array<{ id: string }>
    lessonIds.push(...rows.map((r) => r.id))
  }

  const scopeJoin = lessonIds.length
    ? `AND p.lesson_id IN (${lessonIds.map(() => '?').join(',')})`
    : ''

  const wrong = db
    .prepare(
      `
        SELECT p.id, p.lesson_id, p.mode, p.prompt, p.answer, p.choices_json, p.explanation, p.difficulty, p.tags_json
        FROM practice_items p
        JOIN practice_attempts a ON a.practice_item_id = p.id
        WHERE a.user_id = ? AND p.mode = ? AND a.is_correct = 0
        ${scopeJoin}
        ORDER BY a.created_at DESC
        LIMIT 1
      `,
    )
    .get(user.id, mode, ...lessonIds) as
    | {
        id: string
        lesson_id: string
        mode: string
        prompt: string
        answer: string
        choices_json: string | null
        explanation: string
        difficulty: number
        tags_json: string | null
      }
    | undefined

  const pickRandom = db
    .prepare(
      `
        SELECT p.id, p.lesson_id, p.mode, p.prompt, p.answer, p.choices_json, p.explanation, p.difficulty, p.tags_json
        FROM practice_items p
        WHERE p.mode = ?
        ${scopeJoin}
        ORDER BY RANDOM()
        LIMIT 1
      `,
    )
    .get(mode, ...lessonIds) as
    | {
        id: string
        lesson_id: string
        mode: string
        prompt: string
        answer: string
        choices_json: string | null
        explanation: string
        difficulty: number
        tags_json: string | null
      }
    | undefined

  const item = wrong ?? pickRandom
  if (!item) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '暂无练习题' } })
    return
  }

  res.status(200).json({
    data: {
      item: {
        id: item.id,
        lessonId: item.lesson_id,
        mode: item.mode,
        prompt: item.prompt,
        choices: item.choices_json ? (JSON.parse(item.choices_json) as string[]) : undefined,
        difficulty: item.difficulty,
        tags: item.tags_json ? (JSON.parse(item.tags_json) as string[]) : undefined,
      },
    },
  })
})

router.post('/attempts', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const practiceItemId = String(req.body?.practiceItemId ?? '')
  const spentMs = Number(req.body?.spentMs ?? 0)
  const choice = typeof req.body?.choice === 'string' ? req.body.choice : undefined
  const text = typeof req.body?.text === 'string' ? req.body.text : undefined

  if (!practiceItemId) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'practiceItemId 必填' } })
    return
  }

  const pi = db
    .prepare('SELECT id, mode, lesson_id, answer, explanation FROM practice_items WHERE id = ?')
    .get(practiceItemId) as
    | { id: string; mode: string; lesson_id: string; answer: string; explanation: string }
    | undefined
  if (!pi) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '练习题不存在' } })
    return
  }

  const expected = pi.answer.trim()
  const input = (choice ?? text ?? '').trim()
  const isCorrect =
    pi.mode === 'speaking' ? true : Boolean(input) && input.toLowerCase() === expected.toLowerCase()
  const score = isCorrect ? 1 : 0

  const attemptId = randomUUID()
  const createdAt = nowIso()
  db.prepare(
    'INSERT INTO practice_attempts (id, user_id, practice_item_id, mode, is_correct, score, spent_ms, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    attemptId,
    user.id,
    practiceItemId,
    pi.mode,
    isCorrect ? 1 : 0,
    Number.isFinite(score) ? score : 0,
    Number.isFinite(spentMs) ? spentMs : 0,
    createdAt,
  )

  res.status(201).json({
    data: {
      result: {
        attemptId,
        mode: pi.mode,
        score,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
        spentMs: Number.isFinite(spentMs) ? spentMs : 0,
      },
      feedback: {
        isCorrect,
        explanation: pi.explanation,
      },
    },
  })
})

export default router
