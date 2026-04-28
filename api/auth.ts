import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export type AuthUser = {
  id: string
  email: string
  displayName: string
}

const secret = process.env.AUTH_SECRET ?? 'dev-secret'

export function signAccessToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      displayName: user.displayName,
    },
    secret,
    { expiresIn: '7d' },
  )
}

export function readAuthUser(req: Request): AuthUser | null {
  const auth = req.headers.authorization
  if (!auth) return null
  const [, token] = auth.split(' ')
  if (!token) return null
  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload
    const sub = payload.sub
    const email = payload.email
    const displayName = payload.displayName
    if (typeof sub !== 'string' || typeof email !== 'string' || typeof displayName !== 'string') {
      return null
    }
    return { id: sub, email, displayName }
  } catch {
    return null
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = readAuthUser(req)
  if (!user) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: '请先登录' },
    })
    return
  }
  ;(req as any).authUser = user
  next()
}

export function getAuthUser(req: Request): AuthUser {
  return (req as any).authUser as AuthUser
}

