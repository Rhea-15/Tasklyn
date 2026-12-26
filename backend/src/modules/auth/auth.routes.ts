import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../../config/env.js'
import { authenticate } from '../../middleware/authenticate.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import * as authController from './auth.controller.js'
import { loginSchema, registerSchema, updateProfileSchema } from './auth.schema.js'

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again shortly.',
    },
  },
})

export const authRouter = Router()

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(authController.register))
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(authController.login))
authRouter.post('/logout', asyncHandler(authController.logout))
authRouter.get('/me', authenticate, asyncHandler(authController.me))
authRouter.patch(
  '/me',
  authenticate,
  validate({ body: updateProfileSchema }),
  asyncHandler(authController.updateProfile),
)

