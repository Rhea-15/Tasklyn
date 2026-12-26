import compression from 'compression'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { apiRouter } from './routes/index.js'
import { notFound } from './utils/errors.js'

export function createApp() {
  const app = express()

  // Trust first reverse-proxy hop (Render, Railway, Nginx, Cloudflare) for accurate IPs & secure cookies
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(compression())
  app.use(
    cors({
      origin: env.FRONTEND_URL.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '2mb' }))
  app.use(cookieParser())

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: env.NODE_ENV === 'test' ? 10000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down and try again.',
      },
    },
  })

  app.use('/api', apiLimiter, apiRouter)

  app.use((_req, _res, next) => {
    next(notFound('Endpoint not found'))
  })

  app.use(errorHandler)

  return app
}
