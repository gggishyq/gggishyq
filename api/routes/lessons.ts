import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'

const router = Router()

router.get('/:lessonId', async (req: Request, res: Response): Promise<void> => {
  const lessonId = req.params.lessonId
  const lesson = db
    .prepare(
      'SELECT id, course_id, order_index, title, transcript, audio_url, key_points_json FROM lessons WHERE id = ?',
    )
    .get(lessonId) as
    | {
        id: string
        course_id: string
        order_index: number
        title: string
        transcript: string
        audio_url: string | null
        key_points_json: string
      }
    | undefined

  if (!lesson) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '课时不存在' } })
    return
  }

  res.status(200).json({
    data: {
      lesson: {
        id: lesson.id,
        courseId: lesson.course_id,
        order: lesson.order_index,
        title: lesson.title,
        content: {
          transcript: lesson.transcript,
          keyPoints: JSON.parse(lesson.key_points_json) as string[],
          audioUrl: lesson.audio_url ?? undefined,
        },
      },
    },
  })
})

export default router

