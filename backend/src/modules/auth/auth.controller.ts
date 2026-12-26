import bcrypt from 'bcrypt'
import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../../utils/auth.js'
import { conflict, unauthorized } from '../../utils/errors.js'

const BCRYPT_ROUNDS = 12

export async function register(req: Request, res: Response) {
  const { name, email, password, role } = req.body as {
    name: string
    email: string
    password: string
    role: 'MEMBER' | 'ADMIN'
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw conflict('An account with this email already exists')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  })

  const token = signAuthToken(user.id)
  setAuthCookie(res, token)

  res.status(201).json({ user })
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string }

  const userRecord = await prisma.user.findUnique({ where: { email } })
  if (!userRecord) {
    throw unauthorized('Invalid email or password')
  }

  const valid = await bcrypt.compare(password, userRecord.passwordHash)
  if (!valid) {
    throw unauthorized('Invalid email or password')
  }

  const token = signAuthToken(userRecord.id)
  setAuthCookie(res, token)

  res.status(200).json({
    user: {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.createdAt,
    },
  })
}

export async function logout(_req: Request, res: Response) {
  clearAuthCookie(res)
  res.status(204).send()
}

export async function me(req: Request, res: Response) {
  res.status(200).json({ user: req.user })
}

export async function updateProfile(req: Request, res: Response) {
  const userId = req.user!.id
  const { name, email } = req.body as { name?: string; email?: string }

  if (email && email !== req.user!.email) {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing && existing.id !== userId) {
      throw conflict('An account with this email already exists')
    }
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  })

  res.status(200).json({ user })
}

