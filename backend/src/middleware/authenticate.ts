import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database.js'
import { env } from '../config/env.js'
import { unauthorized } from '../utils/errors.js'

interface JwtPayload {
  sub: string
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const cookieToken = req.cookies?.[env.COOKIE_NAME] as string | undefined
    const authHeader = req.headers.authorization
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined

    const token = cookieToken || bearerToken
    if (!token) {
      throw unauthorized('Authentication required')
    }

    let decoded: JwtPayload
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    } catch {
      throw unauthorized('Invalid or expired session')
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      throw unauthorized('User account not found')
    }

    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

