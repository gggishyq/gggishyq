/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import courseRoutes from './routes/courses.js'
import lessonRoutes from './routes/lessons.js'
import practiceRoutes from './routes/practice.js'
import progressRoutes from './routes/progress.js'
import recommendRoutes from './routes/recommend.js'
import communityRoutes from './routes/community.js'
import achievementRoutes from './routes/achievements.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(
  cors({
    origin: true,
  }),
)
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/lessons', lessonRoutes)
app.use('/api/practice', practiceRoutes)
app.use('/api/progress', progressRoutes)
app.use('/api/recommend', recommendRoutes)
app.use('/api/community', communityRoutes)
app.use('/api/achievements', achievementRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({ data: { ok: true } })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Server internal error' },
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'API not found' },
  })
})

export default app
