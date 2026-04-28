import { Router, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { requireAuth, getAuthUser } from '../auth.js'
import { nowIso } from '../repo.js'

const router = Router()

router.get('/topics', async (req: Request, res: Response): Promise<void> => {
  const rows = db.prepare('SELECT id, name FROM topics ORDER BY name ASC').all() as Array<{
    id: string
    name: string
  }>
  res.status(200).json({ data: { topics: rows } })
})

router.get('/posts', async (req: Request, res: Response): Promise<void> => {
  const topicId = typeof req.query.topicId === 'string' ? req.query.topicId : undefined
  const limit = Math.min(Number(req.query.limit ?? 20) || 20, 50)
  const offset = Number(req.query.offset ?? 0) || 0

  const rows = db
    .prepare(
      `
        SELECT p.id, p.topic_id, p.user_id, p.title, p.content, p.like_count, p.created_at,
               u.display_name as author
        FROM posts p
        JOIN users u ON u.id = p.user_id
        ${topicId ? 'WHERE p.topic_id = ?' : ''}
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `,
    )
    .all(...(topicId ? [topicId] : []), limit, offset) as Array<{
    id: string
    topic_id: string
    user_id: string
    title: string
    content: string
    like_count: number
    created_at: string
    author: string
  }>

  const postIds = rows.map((r) => r.id)
  const commentCounts = new Map<string, number>()
  if (postIds.length) {
    const counts = db
      .prepare(
        `
          SELECT post_id as postId, COUNT(*) as c
          FROM comments
          WHERE post_id IN (${postIds.map(() => '?').join(',')})
          GROUP BY post_id
        `,
      )
      .all(...postIds) as Array<{ postId: string; c: number }>
    for (const c of counts) commentCounts.set(c.postId, c.c)
  }

  res.status(200).json({
    data: {
      posts: rows.map((r) => ({
        id: r.id,
        topicId: r.topic_id,
        author: { id: r.user_id, displayName: r.author },
        title: r.title,
        content: r.content,
        likeCount: r.like_count,
        commentCount: commentCounts.get(r.id) ?? 0,
        createdAt: r.created_at,
      })),
      pagination: { limit, offset },
    },
  })
})

router.get('/posts/:id/comments', async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id
  const rows = db
    .prepare(
      `
        SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.display_name as author
        FROM comments c
        JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC
      `,
    )
    .all(id) as Array<{ id: string; post_id: string; user_id: string; content: string; created_at: string; author: string }>

  res.status(200).json({
    data: {
      comments: rows.map((r) => ({
        id: r.id,
        postId: r.post_id,
        author: { id: r.user_id, displayName: r.author },
        content: r.content,
        createdAt: r.created_at,
      })),
    },
  })
})

router.post('/posts', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const topicId = String(req.body?.topicId ?? '')
  const title = String(req.body?.title ?? '').trim()
  const content = String(req.body?.content ?? '').trim()

  if (!topicId || !title || !content) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'topicId、title、content 必填' } })
    return
  }

  const topic = db.prepare('SELECT id FROM topics WHERE id = ?').get(topicId) as { id: string } | undefined
  if (!topic) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '话题不存在' } })
    return
  }

  const id = randomUUID()
  const createdAt = nowIso()
  db.prepare(
    'INSERT INTO posts (id, topic_id, user_id, title, content, like_count, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)',
  ).run(id, topicId, user.id, title, content, createdAt)

  res.status(201).json({
    data: {
      post: {
        id,
        topicId,
        author: { id: user.id, displayName: user.displayName },
        title,
        content,
        likeCount: 0,
        createdAt,
      },
    },
  })
})

router.post('/posts/:id/comments', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req)
  const postId = req.params.id
  const content = String(req.body?.content ?? '').trim()

  if (!content) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'content 必填' } })
    return
  }

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId) as { id: string } | undefined
  if (!post) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '帖子不存在' } })
    return
  }

  const id = randomUUID()
  const createdAt = nowIso()
  db.prepare('INSERT INTO comments (id, post_id, user_id, content, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    postId,
    user.id,
    content,
    createdAt,
  )

  res.status(201).json({
    data: {
      comment: { id, postId, author: { id: user.id, displayName: user.displayName }, content, createdAt },
    },
  })
})

router.post('/posts/:id/like', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const postId = req.params.id
  const post = db.prepare('SELECT id, like_count FROM posts WHERE id = ?').get(postId) as
    | { id: string; like_count: number }
    | undefined
  if (!post) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: '帖子不存在' } })
    return
  }
  db.prepare('UPDATE posts SET like_count = like_count + 1 WHERE id = ?').run(postId)
  const updated = db.prepare('SELECT like_count FROM posts WHERE id = ?').get(postId) as { like_count: number }
  res.status(200).json({ data: { likeCount: updated.like_count } })
})

export default router

