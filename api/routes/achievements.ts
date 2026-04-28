import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import { requireAuth, getAuthUser } from '../auth.js'

const router = Router()

router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const rows = db
    .prepare(
      `
        SELECT a.id, a.code, a.name, a.description, a.points,
               ua.unlocked_at as unlockedAt
        FROM achievements a
        LEFT JOIN user_achievements ua
          ON ua.achievement_id = a.id AND ua.user_id = ?
        ORDER BY a.points ASC
      `,
    )
    .all(user.id) as Array<{
    id: string
    code: string
    name: string
    description: string
    points: number
    unlockedAt: string | null
  }>

  res.status(200).json({
    data: {
      achievements: rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        points: r.points,
        unlockedAt: r.unlockedAt ?? undefined,
        unlocked: Boolean(r.unlockedAt),
      })),
    },
  })
})

router.get('/leaderboard', async (req: Request, res: Response): Promise<void> => {
  const limit = Math.min(Number(req.query.limit ?? 20) || 20, 50)

  const rows = db
    .prepare(
      `
        SELECT u.id, u.display_name as displayName,
          (
            COALESCE((SELECT SUM(a.points)
              FROM user_achievements ua
              JOIN achievements a ON a.id = ua.achievement_id
              WHERE ua.user_id = u.id), 0)
            +
            COALESCE((SELECT SUM(CASE WHEN is_correct = 1 THEN 2 ELSE 0 END)
              FROM practice_attempts pa
              WHERE pa.user_id = u.id), 0)
            +
            COALESCE((SELECT SUM(CASE WHEN lp.status = 'completed' THEN 10 ELSE 0 END)
              FROM lesson_progress lp
              WHERE lp.user_id = u.id), 0)
          ) as points
        FROM users u
        ORDER BY points DESC, u.created_at ASC
        LIMIT ?
      `,
    )
    .all(limit) as Array<{ id: string; displayName: string; points: number }>

  res.status(200).json({ data: { users: rows } })
})

export default router

