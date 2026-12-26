import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

process.env.NODE_ENV = 'test'
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
}
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-at-least-32-chars-long'

import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'

const app = createApp()

async function resetDb() {
  await prisma.notification.deleteMany()
  await prisma.issueHistory.deleteMany()
  await prisma.comment.deleteMany()
  await prisma.issueLabel.deleteMany()
  await prisma.issue.deleteMany()
  await prisma.savedFilter.deleteMany()
  await prisma.label.deleteMany()
  await prisma.projectMember.deleteMany()
  await prisma.project.deleteMany()
  await prisma.user.deleteMany()
}

async function registerAgent(name: string, email: string) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  })
  expect(res.status).toBe(201)
  return { agent, user: res.body.user as { id: string; name: string; email: string } }
}

describe('Tasklyn API integration tests', () => {
  beforeAll(async () => {
    await prisma.$connect()
  })

  beforeEach(async () => {
    await resetDb()
  })

  afterAll(async () => {
    await resetDb()
    await prisma.$disconnect()
  })

  it('enforces valid workflow transitions: OPEN -> IN_PROGRESS -> IN_REVIEW -> CLOSED -> OPEN', async () => {
    const { agent } = await registerAgent('Owner User', 'owner@test.dev')
    const projRes = await agent
      .post('/api/projects')
      .send({ name: 'Alpha', identifier: 'AL', description: 'Alpha project' })
    expect(projRes.status).toBe(201)
    const projectId = projRes.body.project.id as string

    const issueRes = await agent
      .post(`/api/projects/${projectId}/issues`)
      .send({ title: 'Workflow test issue', type: 'TASK', priority: 'MEDIUM' })
    expect(issueRes.status).toBe(201)
    const issueId = issueRes.body.issue.id as string
    expect(issueRes.body.issue.status).toBe('OPEN')

    const s1 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'IN_PROGRESS' })
    expect(s1.status).toBe(200)
    expect(s1.body.issue.status).toBe('IN_PROGRESS')

    const s2 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'IN_REVIEW' })
    expect(s2.status).toBe(200)
    expect(s2.body.issue.status).toBe('IN_REVIEW')

    const s3 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'CLOSED' })
    expect(s3.status).toBe(200)
    expect(s3.body.issue.status).toBe('CLOSED')

    const s4 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'OPEN' })
    expect(s4.status).toBe(200)
    expect(s4.body.issue.status).toBe('OPEN')
    expect(s4.body.history).toHaveLength(4)
  })

  it('rejects invalid workflow transitions and direct status updates via PATCH', async () => {
    const { agent } = await registerAgent('Owner User', 'owner@test.dev')
    const projRes = await agent
      .post('/api/projects')
      .send({ name: 'Beta', identifier: 'BT' })
    const projectId = projRes.body.project.id as string

    const issueRes = await agent
      .post(`/api/projects/${projectId}/issues`)
      .send({ title: 'Invalid transition test', type: 'BUG', priority: 'HIGH' })
    const issueId = issueRes.body.issue.id as string

    // OPEN -> CLOSED (invalid)
    const bad1 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'CLOSED' })
    expect(bad1.status).toBe(400)

    // OPEN -> IN_REVIEW (invalid)
    const bad2 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'IN_REVIEW' })
    expect(bad2.status).toBe(400)

    // OPEN -> OPEN (same-status no-op rejected)
    const badSame = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'OPEN' })
    expect(badSame.status).toBe(400)

    // Direct PATCH with status rejected
    const badPatch = await agent
      .patch(`/api/projects/${projectId}/issues/${issueId}`)
      .send({ status: 'IN_PROGRESS' })
    expect(badPatch.status).toBe(400)

    // Move to IN_PROGRESS, then try IN_PROGRESS -> CLOSED (invalid)
    await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'IN_PROGRESS' })
    const bad3 = await agent
      .post(`/api/projects/${projectId}/issues/${issueId}/transition`)
      .send({ status: 'CLOSED' })
    expect(bad3.status).toBe(400)
  })

  it('prevents non-members from accessing a project or its issues, and prevents members from managing membership', async () => {
    const owner = await registerAgent('Owner', 'owner@test.dev')
    const member = await registerAgent('Member', 'member@test.dev')
    const outsider = await registerAgent('Outsider', 'outsider@test.dev')

    const projRes = await owner.agent
      .post('/api/projects')
      .send({ name: 'Private Project', identifier: 'PRV' })
    const projectId = projRes.body.project.id as string

    await owner.agent
      .post(`/api/projects/${projectId}/members`)
      .send({ email: member.user.email, role: 'MEMBER' })

    // Non-member cannot view project or issues
    const outsiderProj = await outsider.agent.get(`/api/projects/${projectId}`)
    expect(outsiderProj.status).toBe(403)

    const outsiderIssues = await outsider.agent.get(`/api/projects/${projectId}/issues`)
    expect(outsiderIssues.status).toBe(403)

    // Member cannot add or remove project members
    const memberAdd = await member.agent
      .post(`/api/projects/${projectId}/members`)
      .send({ email: outsider.user.email, role: 'MEMBER' })
    expect(memberAdd.status).toBe(403)

    const memberRemove = await member.agent.delete(
      `/api/projects/${projectId}/members/${owner.user.id}`,
    )
    expect(memberRemove.status).toBe(403)
  })

  it('records separate audit history entries for multiple changed fields and leaves no partial history on failure', async () => {
    const owner = await registerAgent('Owner', 'owner@test.dev')
    const outsider = await registerAgent('Outsider', 'outsider@test.dev')

    const projRes = await owner.agent
      .post('/api/projects')
      .send({ name: 'Audit Proj', identifier: 'AUD' })
    const projectId = projRes.body.project.id as string

    const issueRes = await owner.agent.post(`/api/projects/${projectId}/issues`).send({
      title: 'Original title',
      description: 'Original desc',
      type: 'TASK',
      priority: 'LOW',
    })
    const issueId = issueRes.body.issue.id as string

    // Multi-field update
    const updRes = await owner.agent.patch(`/api/projects/${projectId}/issues/${issueId}`).send({
      title: 'Updated title',
      priority: 'URGENT',
      type: 'BUG',
    })
    expect(updRes.status).toBe(200)
    expect(updRes.body.history).toHaveLength(3)
    const fields = updRes.body.history.map((h: { field: string }) => h.field)
    expect(fields).toEqual(expect.arrayContaining(['title', 'priority', 'type']))

    // Failed transaction: valid title change + invalid assignee from outside project
    const failRes = await owner.agent.patch(`/api/projects/${projectId}/issues/${issueId}`).send({
      title: 'Should roll back',
      assigneeId: outsider.user.id,
    })
    expect(failRes.status).toBe(400)

    const checkIssue = await owner.agent.get(`/api/projects/${projectId}/issues/${issueId}`)
    expect(checkIssue.body.issue.title).toBe('Updated title')
    expect(checkIssue.body.history).toHaveLength(3)
  })

  it('creates an in-app notification when a comment mentions a project member', async () => {
    const owner = await registerAgent('Aditi Sharma', 'owner@test.dev')
    const member = await registerAgent('Asha Patel', 'member@test.dev')

    const projRes = await owner.agent
      .post('/api/projects')
      .send({ name: 'Notify Proj', identifier: 'NTF' })
    const projectId = projRes.body.project.id as string

    await owner.agent
      .post(`/api/projects/${projectId}/members`)
      .send({ email: member.user.email, role: 'MEMBER' })

    const issueRes = await owner.agent
      .post(`/api/projects/${projectId}/issues`)
      .send({ title: 'Notification trigger', type: 'TASK', priority: 'MEDIUM' })
    const issueId = issueRes.body.issue.id as string

    const commentRes = await owner.agent
      .post(`/api/projects/${projectId}/issues/${issueId}/comments`)
      .send({ content: 'Hey @[Asha Patel], please take a look at this!' })
    expect(commentRes.status).toBe(201)

    const notifRes = await member.agent.get('/api/notifications')
    expect(notifRes.status).toBe(200)
    expect(notifRes.body.notifications).toHaveLength(1)
    expect(notifRes.body.notifications[0].type).toBe('MENTION')
    expect(notifRes.body.notifications[0].isRead).toBe(false)
  })

  it('isolates private saved filters per user and supports server-side filtering and pagination', async () => {
    const owner = await registerAgent('Owner', 'owner@test.dev')
    const member = await registerAgent('Member', 'member@test.dev')

    const projRes = await owner.agent
      .post('/api/projects')
      .send({ name: 'Filter Proj', identifier: 'FLT' })
    const projectId = projRes.body.project.id as string
    const labels = projRes.body.project.labels as Array<{ id: string; name: string }>
    const frontendLabel = labels.find((l) => l.name === 'Frontend')!

    await owner.agent
      .post(`/api/projects/${projectId}/members`)
      .send({ email: member.user.email, role: 'MEMBER' })

    // Create a private saved filter as owner
    const sfRes = await owner.agent
      .post(`/api/projects/${projectId}/saved-filters`)
      .send({
        name: 'Owner Private Filter',
        filters: { query: '', status: 'OPEN', priority: 'HIGH', assignee: '', label: '', type: '' },
      })
    expect(sfRes.status).toBe(201)
    const filterId = sfRes.body.savedFilter.id as string

    // Member cannot see or delete owner's saved filter
    const memberList = await member.agent.get(`/api/projects/${projectId}/saved-filters`)
    expect(memberList.status).toBe(200)
    expect(memberList.body.savedFilters).toHaveLength(0)

    const memberDelete = await member.agent.delete(
      `/api/projects/${projectId}/saved-filters/${filterId}`,
    )
    expect(memberDelete.status).toBe(404)

    // Create 5 issues for pagination + combined filter tests
    for (let k = 1; k <= 5; k++) {
      await owner.agent.post(`/api/projects/${projectId}/issues`).send({
        title: k <= 3 ? `Login bug ${k}` : `Other task ${k}`,
        type: k <= 3 ? 'BUG' : 'TASK',
        priority: k <= 3 ? 'HIGH' : 'LOW',
        labelIds: k <= 3 ? [frontendLabel.id] : [],
      })
    }

    const pageRes = await owner.agent.get(
      `/api/projects/${projectId}/issues?type=BUG&priority=HIGH&labelId=${frontendLabel.id}&search=Login&page=1&limit=2`,
    )
    expect(pageRes.status).toBe(200)
    expect(pageRes.body.totalResults).toBe(3)
    expect(pageRes.body.totalPages).toBe(2)
    expect(pageRes.body.issues).toHaveLength(2)
  })
})

