import { PrismaClient, type IssuePriority, type IssueStatus, type IssueType } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const DEMO_PASSWORD = 'TasklynDemo123!'

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12)

  const usersData = [
    { name: 'Aditi Sharma', email: 'owner@tasklyn.demo' },
    { name: 'Asha Patel', email: 'member@tasklyn.demo' },
    { name: 'Rhea Kim', email: 'rhea@tasklyn.demo' },
    { name: 'Daniel Brooks', email: 'daniel@tasklyn.demo' },
    { name: 'Maya Chen', email: 'maya@tasklyn.demo' },
  ]

  const users = await Promise.all(
    usersData.map((u) =>
      prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name },
        create: { name: u.name, email: u.email, passwordHash },
      }),
    ),
  )

  const [owner, member, rhea, daniel, maya] = users

  const ppProject = await prisma.project.upsert({
    where: { identifier: 'PP' },
    update: {},
    create: {
      name: 'Paperpillar',
      identifier: 'PP',
      description: 'Fintech Web Application',
      ownerId: owner.id,
      nextIssueNumber: 12,
    },
  })

  const dsProject = await prisma.project.upsert({
    where: { identifier: 'DS' },
    update: {},
    create: {
      name: 'Design System',
      identifier: 'DS',
      description: 'Shared components and design foundations',
      ownerId: maya.id,
      nextIssueNumber: 2,
    },
  })

  const ppMembers = [
    { userId: owner.id, role: 'OWNER' as const },
    { userId: member.id, role: 'MEMBER' as const },
    { userId: rhea.id, role: 'MEMBER' as const },
    { userId: daniel.id, role: 'MEMBER' as const },
    { userId: maya.id, role: 'MEMBER' as const },
  ]

  for (const m of ppMembers) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: ppProject.id, userId: m.userId } },
      update: {},
      create: { projectId: ppProject.id, userId: m.userId, role: m.role },
    })
  }

  const dsMembers = [
    { userId: maya.id, role: 'OWNER' as const },
    { userId: owner.id, role: 'MEMBER' as const },
    { userId: member.id, role: 'MEMBER' as const },
    { userId: rhea.id, role: 'MEMBER' as const },
  ]

  for (const m of dsMembers) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: dsProject.id, userId: m.userId } },
      update: {},
      create: { projectId: dsProject.id, userId: m.userId, role: m.role },
    })
  }

  const labelDefs = [
    { name: 'Frontend', colour: '#244d3b' },
    { name: 'Backend', colour: '#366caa' },
    { name: 'Design', colour: '#823e2d' },
    { name: 'Payments', colour: '#92651b' },
    { name: 'Accessibility', colour: '#3c795f' },
    { name: 'QA', colour: '#52645a' },
  ]

  const ppLabels = await Promise.all(
    labelDefs.map((l) =>
      prisma.label.upsert({
        where: { projectId_name: { projectId: ppProject.id, name: l.name } },
        update: {},
        create: { projectId: ppProject.id, name: l.name, colour: l.colour },
      }),
    ),
  )

  const dsLabels = await Promise.all(
    labelDefs.slice(0, 3).map((l) =>
      prisma.label.upsert({
        where: { projectId_name: { projectId: dsProject.id, name: l.name } },
        update: {},
        create: { projectId: dsProject.id, name: l.name, colour: l.colour },
      }),
    ),
  )

  const labelByName = new Map(ppLabels.map((l) => [l.name, l]))
  const dsLabelByName = new Map(dsLabels.map((l) => [l.name, l]))

  const relativeDay = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d
  }

  const seedIssues: Array<{
    identifier: string
    title: string
    description: string
    type: IssueType
    status: IssueStatus
    priority: IssuePriority
    assigneeId: string | null
    createdById: string
    labelNames: string[]
    dueDate: Date | null
  }> = [
    {
      identifier: 'PP-1',
      title: 'Login Authentication',
      description:
        '## Context\nCustomers need a reliable way to sign in to their Paperpillar account.\n\n- Validate the sign-in form\n- Make error messages clear and actionable\n- Verify the experience on mobile',
      type: 'TASK',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assigneeId: owner.id,
      createdById: member.id,
      labelNames: ['Frontend', 'Backend'],
      dueDate: relativeDay(4),
    },
    {
      identifier: 'PP-2',
      title: 'Payment Gateway Bug',
      description:
        '## Overview\nInvestigate intermittent 502 responses on card settlement retries.',
      type: 'BUG',
      status: 'OPEN',
      priority: 'URGENT',
      assigneeId: member.id,
      createdById: rhea.id,
      labelNames: ['Payments', 'Backend'],
      dueDate: relativeDay(2),
    },
    {
      identifier: 'PP-3',
      title: 'Dashboard Responsiveness',
      description: 'Ensure tablet and mobile breakpoints stack summary cards cleanly.',
      type: 'TASK',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      assigneeId: owner.id,
      createdById: daniel.id,
      labelNames: ['Frontend', 'Design'],
      dueDate: relativeDay(5),
    },
    {
      identifier: 'PP-4',
      title: 'Fix balance rounding',
      description: 'Currency rounding off by 1 cent on multi-currency transfers.',
      type: 'BUG',
      status: 'OPEN',
      priority: 'HIGH',
      assigneeId: member.id,
      createdById: owner.id,
      labelNames: ['Payments'],
      dueDate: relativeDay(3),
    },
    {
      identifier: 'PP-5',
      title: 'Improve table keyboard navigation',
      description: 'Add full keyboard focus management to issue rows.',
      type: 'TASK',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      assigneeId: rhea.id,
      createdById: owner.id,
      labelNames: ['Accessibility', 'Frontend'],
      dueDate: relativeDay(7),
    },
    {
      identifier: 'PP-6',
      title: 'Review transaction filters',
      description: 'Verify multi-filter combinations on the transaction table.',
      type: 'TASK',
      status: 'IN_REVIEW',
      priority: 'LOW',
      assigneeId: daniel.id,
      createdById: member.id,
      labelNames: ['QA'],
      dueDate: relativeDay(9),
    },
    {
      identifier: 'PP-7',
      title: 'Fix notification spacing',
      description: 'Adjust padding in notification popover on narrow viewports.',
      type: 'BUG',
      status: 'CLOSED',
      priority: 'LOW',
      assigneeId: maya.id,
      createdById: rhea.id,
      labelNames: ['Design'],
      dueDate: null,
    },
    {
      identifier: 'PP-8',
      title: 'Add transfer confirmation',
      description: 'Show a confirmation summary modal before executing wire transfers.',
      type: 'TASK',
      status: 'CLOSED',
      priority: 'HIGH',
      assigneeId: owner.id,
      createdById: owner.id,
      labelNames: ['Frontend', 'Payments'],
      dueDate: null,
    },
    {
      identifier: 'PP-9',
      title: 'Test password recovery',
      description: 'Verify reset token expiration and error states.',
      type: 'TASK',
      status: 'OPEN',
      priority: 'MEDIUM',
      assigneeId: null,
      createdById: member.id,
      labelNames: ['QA', 'Backend'],
      dueDate: relativeDay(10),
    },
    {
      identifier: 'PP-10',
      title: 'Clean up form validation',
      description: 'Unify inline validation messages across settings forms.',
      type: 'BUG',
      status: 'OPEN',
      priority: 'LOW',
      assigneeId: null,
      createdById: daniel.id,
      labelNames: ['Frontend', 'Accessibility'],
      dueDate: null,
    },
  ]

  const existingCount = await prisma.issue.count({ where: { projectId: ppProject.id } })
  if (existingCount === 0) {
    for (const item of seedIssues) {
      const created = await prisma.issue.create({
        data: {
          projectId: ppProject.id,
          identifier: item.identifier,
          title: item.title,
          description: item.description,
          type: item.type,
          status: item.status,
          priority: item.priority,
          assigneeId: item.assigneeId,
          createdById: item.createdById,
          dueDate: item.dueDate,
          labels: {
            create: item.labelNames
              .map((name) => labelByName.get(name)?.id)
              .filter((id): id is string => Boolean(id))
              .map((labelId) => ({ labelId })),
          },
        },
      })

      if (item.identifier === 'PP-1') {
        await prisma.issueHistory.create({
          data: {
            issueId: created.id,
            actorId: member.id,
            field: 'status',
            oldValue: 'OPEN',
            newValue: 'IN_PROGRESS',
          },
        })
      }
      if (item.identifier === 'PP-2') {
        await prisma.issueHistory.create({
          data: {
            issueId: created.id,
            actorId: rhea.id,
            field: 'priority',
            oldValue: 'MEDIUM',
            newValue: 'URGENT',
          },
        })
      }
      if (item.identifier === 'PP-3') {
        const c = await prisma.comment.create({
          data: {
            issueId: created.id,
            authorId: daniel.id,
            content:
              'The layout is looking good @[Aditi Sharma]. Let us double-check the tablet breakpoint before merging.',
          },
        })
        await prisma.notification.create({
          data: {
            recipientId: owner.id,
            actorId: daniel.id,
            issueId: created.id,
            commentId: c.id,
            type: 'MENTION',
            message: `Daniel Brooks mentioned you in ${created.identifier}: ${created.title}.`,
          },
        })
      }
    }
  }

  const dsExisting = await prisma.issue.count({ where: { projectId: dsProject.id } })
  if (dsExisting === 0) {
    await prisma.issue.create({
      data: {
        projectId: dsProject.id,
        identifier: 'DS-1',
        title: 'Document button variants',
        description: 'Document primary, secondary, and ghost button tokens in Storybook.',
        type: 'TASK',
        status: 'OPEN',
        priority: 'MEDIUM',
        assigneeId: maya.id,
        createdById: owner.id,
        labels: dsLabelByName.get('Design')
          ? { create: [{ labelId: dsLabelByName.get('Design')!.id }] }
          : undefined,
      },
    })
  }

  const savedPresets = (userId: string) => [
    {
      name: 'My Open Bugs',
      filters: { query: '', status: 'OPEN', priority: '', assignee: userId, label: '', type: 'BUG' },
    },
    {
      name: 'High Priority Issues',
      filters: { query: '', status: '', priority: 'HIGH', assignee: '', label: '', type: '' },
    },
    {
      name: 'Issues Assigned to Me',
      filters: { query: '', status: '', priority: '', assignee: userId, label: '', type: '' },
    },
    {
      name: 'Issues Awaiting Review',
      filters: { query: '', status: 'IN_REVIEW', priority: '', assignee: '', label: '', type: '' },
    },
  ]

  for (const u of [owner, member]) {
    const existingFilters = await prisma.savedFilter.count({
      where: { userId: u.id, projectId: ppProject.id },
    })
    if (existingFilters === 0) {
      await prisma.savedFilter.createMany({
        data: savedPresets(u.id).map((p) => ({
          userId: u.id,
          projectId: ppProject.id,
          name: p.name,
          filters: p.filters,
        })),
      })
    }
  }

  console.log('Seed completed successfully.')
  console.log('Demo Owner: owner@tasklyn.demo / TasklynDemo123!')
  console.log('Demo Member: member@tasklyn.demo / TasklynDemo123!')
}

main()
  .catch((err) => {
    console.error('Seed error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

