import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import { requireAuth, getAuthUser } from '../auth.js'

const router = Router()

router.get('/next-step', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)

  const accuracyRows = db
    .prepare(
      `
        SELECT mode,
               SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct,
               COUNT(*) as total
        FROM practice_attempts
        WHERE user_id = ?
        GROUP BY mode
      `,
    )
    .all(user.id) as Array<{ mode: string; correct: number; total: number }>

  const modes = ['word', 'grammar', 'listening', 'speaking'] as const
  const byMode = new Map<string, { correct: number; total: number }>()
  for (const m of modes) byMode.set(m, { correct: 0, total: 0 })
  for (const r of accuracyRows) {
    byMode.set(r.mode, { correct: Number(r.correct ?? 0), total: Number(r.total ?? 0) })
  }

  const focus = modes
    .map((m) => {
      const s = byMode.get(m) ?? { correct: 0, total: 0 }
      const acc = s.total ? s.correct / s.total : 0
      return { mode: m, acc, total: s.total }
    })
    .sort((a, b) => {
      if (a.total === 0 && b.total === 0) return 0
      if (a.total === 0) return -1
      if (b.total === 0) return 1
      return a.acc - b.acc
    })[0]

  const lastCourse = db
    .prepare(
      `
        SELECT course_id as courseId
        FROM enrollments
        WHERE user_id = ?
        ORDER BY last_active_at DESC
        LIMIT 1
      `,
    )
    .get(user.id) as { courseId: string } | undefined

  const courseId =
    lastCourse?.courseId ??
    (db.prepare('SELECT id as courseId FROM courses ORDER BY created_at ASC LIMIT 1').get() as
      | { courseId: string }
      | undefined)?.courseId

  let nextLessonId: string | null = null
  if (courseId) {
    const row = db
      .prepare(
        `
          SELECT l.id as lessonId
          FROM lessons l
          LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
          WHERE l.course_id = ? AND (lp.status IS NULL OR lp.status != 'completed')
          ORDER BY l.order_index ASC
          LIMIT 1
        `,
      )
      .get(user.id, courseId) as { lessonId: string } | undefined
    nextLessonId = row?.lessonId ?? null
  }

  res.status(200).json({
    data: {
      focusMode: focus?.mode ?? 'word',
      nextLessonId,
      courseId: courseId ?? null,
    },
  })
})

router.post('/placement-test', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const language = String(req.body?.language ?? 'en')
  const score = Number(req.body?.score ?? 0)

  let levelCode = 'A1'
  if (language === 'ja') levelCode = score >= 70 ? 'N4' : 'N5'
  else if (language === 'ko') levelCode = score >= 70 ? '2' : '1'
  else levelCode = score >= 70 ? 'A2' : 'A1'

  const course = db
    .prepare(
      'SELECT id, language, level_code, title, description FROM courses WHERE language = ? AND level_code = ? LIMIT 1',
    )
    .get(language, levelCode) as
    | { id: string; language: string; level_code: string; title: string; description: string }
    | undefined

  res.status(200).json({
    data: {
      recommended: course
        ? {
            courseId: course.id,
            language: course.language,
            levelCode: course.level_code,
            title: course.title,
            description: course.description,
          }
        : null,
    },
  })
})

export default router

