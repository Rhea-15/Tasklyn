import type { CookieOptions, Response } from 'express'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from '../config/env.js'

export function signAuthToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  }
  return jwt.sign({ sub: userId }, env.JWT_SECRET, options)
}

export function getAuthCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production'
  const secure =
    env.COOKIE_SECURE !== undefined ? env.COOKIE_SECURE === 'true' : isProd
  const sameSite = env.COOKIE_SAMESITE ?? (isProd && secure ? 'none' : 'lax')
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions())
}

export function clearAuthCookie(res: Response) {
  const { maxAge: _maxAge, ...clearOpts } = getAuthCookieOptions()
  res.clearCookie(env.COOKIE_NAME, clearOpts)
}

