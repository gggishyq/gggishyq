import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { signAccessToken, readAuthUser, requireAuth, getAuthUser } from '../auth.js'
import { ensureUserAchievement, getAchievementIdByCode, nowIso } from '../repo.js'

const router = Router()

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  const displayName = String(req.body?.displayName ?? '').trim()

  if (!email || !password || !displayName) {
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: '请提供 email、password、displayName' },
    })
    return
  }
  if (password.length < 6) {
    res.status(400).json({
      error: { code: 'WEAK_PASSWORD', message: '密码至少 6 位' },
    })
    return
  }

  const existed = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined
  if (existed) {
    res.status(409).json({
      error: { code: 'EMAIL_EXISTS', message: '该邮箱已注册' },
    })
    return
  }

  const id = randomUUID()
  const passwordHash = await bcrypt.hash(password, 10)
  const createdAt = nowIso()

  db.prepare(
    'INSERT INTO users (id, email, password_hash, display_name, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, email, passwordHash, displayName, createdAt)

  const user = { id, email, displayName }
  const accessToken = signAccessToken(user)
  res.status(201).json({ data: { user, accessToken } })
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  if (!email || !password) {
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: '请提供 email、password' },
    })
    return
  }

  const row = db
    .prepare('SELECT id, email, password_hash, display_name FROM users WHERE email = ?')
    .get(email) as { id: string; email: string; password_hash: string; display_name: string } | undefined

  if (!row) {
    res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' } })
    return
  }

  const ok = await bcrypt.compare(password, row.password_hash)
  if (!ok) {
    res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' } })
    return
  }

  const user = { id: row.id, email: row.email, displayName: row.display_name }
  const accessToken = signAccessToken(user)

  const achId = getAchievementIdByCode('FIRST_LOGIN')
  if (achId) ensureUserAchievement(user.id, achId, nowIso())

  res.status(200).json({ data: { user, accessToken } })
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({ data: { ok: true } })
})

router.get('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const authUser = getAuthUser(req)
  const row = db
    .prepare('SELECT id, email, display_name, created_at FROM users WHERE id = ?')
    .get(authUser.id) as
    | { id: string; email: string; display_name: string; created_at: string }
    | undefined
  if (!row) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: '请先登录' } })
    return
  }
  res.status(200).json({
    data: {
      user: {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        createdAt: row.created_at,
      },
    },
  })
})

router.get('/session', async (req: Request, res: Response): Promise<void> => {
  const user = readAuthUser(req)
  res.status(200).json({ data: { user } })
})

export default router
