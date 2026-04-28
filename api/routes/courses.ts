import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const language = typeof req.query.language === 'string' ? req.query.language : undefined
  const level = typeof req.query.level === 'string' ? req.query.level : undefined

  const where: string[] = []
  const params: Record<string, unknown> = {}
  if (language) {
    where.push('language = @language')
    params.language = language
  }
  if (level) {
    where.push('level_code = @level')
    params.level = level
  }

  const sql = `
    SELECT c.id, c.language, c.level_code, c.title, c.description,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
    FROM courses c
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY c.language ASC, c.level_code ASC, c.created_at ASC
  `

  const rows = db.prepare(sql).all(params) as Array<{
    id: string
    language: string
    level_code: string
    title: string
    description: string
    lesson_count: number
  }>

  res.status(200).json({
    data: {
      courses: rows.map((r) => ({
        id: r.id,
        language: r.language,
        levelCode: r.level_code,
        title: r.title,
        description: r.description,
        lessonCount: r.lesson_count,
      })),
    },
  })
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id
  const course = db
    .prepare('SELECT id, language, level_code, title, description FROM courses WHERE id = ?')
    .get(id) as
    | { id: string; language: string; level_code: string; title: string; description: string }
    | undefined

  if (!course) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '课程不存在' } })
    return
  }

  const lessons = db
    .prepare(
      'SELECT id, order_index, title FROM lessons WHERE course_id = ? ORDER BY order_index ASC',
    )
    .all(id) as Array<{ id: string; order_index: number; title: string }>

  res.status(200).json({
    data: {
      course: {
        id: course.id,
        language: course.language,
        levelCode: course.level_code,
        title: course.title,
        description: course.description,
        lessons: lessons.map((l) => ({ id: l.id, order: l.order_index, title: l.title })),
      },
    },
  })
})

export default router

