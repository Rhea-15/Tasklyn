import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { conflict, notFound } from '../../utils/errors.js'

export async function listLabels(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const labels = await prisma.label.findMany({
    where: { projectId },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, colour: true, createdAt: true },
  })
  res.status(200).json({ labels })
}

export async function createLabel(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const { name, colour } = req.body as { name: string; colour: string }

  const existing = await prisma.label.findUnique({
    where: { projectId_name: { projectId, name } },
  })
  if (existing) {
    throw conflict(`Label "${name}" already exists in this project`)
  }

  const label = await prisma.label.create({
    data: { projectId, name, colour },
    select: { id: true, name: true, colour: true, createdAt: true },
  })

  res.status(201).json({ label })
}

export async function deleteLabel(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const labelId = String(req.params.labelId)
  const existing = await prisma.label.findFirst({
    where: { id: labelId, projectId },
  })
  if (!existing) {
    throw notFound('Label not found in this project')
  }

  await prisma.label.delete({ where: { id: labelId } })
  res.status(204).send()
}
