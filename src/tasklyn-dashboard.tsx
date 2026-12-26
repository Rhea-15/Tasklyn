import { ago, apiToPriority, apiToStatus, apiToType, date, exact, stageColors, stages } from './tasklyn'
import { Avatar, HeroArt, Icon, PriorityMark, Status, TypeMark, ghost, glassPanel, heading, iconButton, panel, secondary } from './tasklyn-ui'
import type { ApiDashboardResponse, ApiIssue, ApiProject, ApiUser } from './types/api'

export function AvatarStack({ users }: { users: ApiUser[] }) {
  return (
    <div className="flex items-center -space-x-2">
      {users.slice(0, 5).map((u) => (
        <span className="rounded-full border-2 border-surface" key={u.id}>
          <Avatar person={u} size={28} />
        </span>
      ))}
      {users.length > 5 && (
        <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-brand text-xs font-bold text-white">
          +{users.length - 5}
        </span>
      )}
    </div>
  )
}

export function Dashboard({
  project,
  dashboard,
  loading,
  manage,
  open,
  go,
  canManage,
}: {
  project: ApiProject
  dashboard: ApiDashboardResponse | null
  loading: boolean
  manage: (mode: 'members' | 'settings') => void
  open: (issueId: string) => void
  go: (v: 'issues' | 'mine' | 'activity') => void
  canManage: boolean
}) {
  const counts = dashboard
    ? [
        dashboard.counts.OPEN,
        dashboard.counts.IN_PROGRESS,
        dashboard.counts.IN_REVIEW,
        dashboard.counts.CLOSED,
      ]
    : [0, 0, 0, 0]
  const totalIssues = dashboard?.totalIssues ?? 0
  const added = dashboard?.addedThisWeek ?? 0
  const recent = dashboard?.recentActivity ?? []
  const my: ApiIssue[] = dashboard?.myIssues ?? []
  let offset = 0

  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[32px] leading-tight font-extrabold tracking-[-.055em] sm:text-[36px]">
            Project overview
          </h1>
          <p className="mt-1.5 text-muted">Here’s what’s happening with your project today.</p>
        </div>
        <div className="hidden items-center gap-2 pb-1.5 font-bold text-muted sm:flex">
          <Icon name="calendar" size={17} />
          {new Date().toLocaleDateString('en', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </div>
      </header>

      <section className="relative isolate overflow-hidden rounded-[23px] border border-white/90 bg-mint/65 bg-[radial-gradient(ellipse_at_1%_0%,#ffffffc9,transparent_63%),radial-gradient(ellipse_at_95%_20%,#a8ccb7a0,transparent_72%)] px-5 py-5 shadow-[inset_0_1px_0_#ffffffd9,0_8px_26px_#244d3b14] backdrop-blur-xl sm:px-6">
        <HeroArt />
        <div className="relative grid gap-3.5 md:w-[62%]">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-brand text-mint shadow-[0_4px_8px_#244d3b30]">
              <Icon name="layers" size={25} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[24px] leading-tight font-extrabold tracking-[-.045em]">
                  {project.name}
                </h2>
                <span className="rounded-md border border-sage-line bg-white/50 px-1.5 py-0.5 text-xs font-extrabold text-brand">
                  {project.identifier}
                </span>
              </div>
              <p className="mt-1 font-semibold text-muted">
                {project.description || 'No description'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <AvatarStack users={project.members.map((m) => m.user)} />
            <span className="font-bold text-muted">{project.members.length} members</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-brand-hover" />
            <span className="font-bold text-muted">{totalIssues} issues</span>
          </div>
          {canManage && (
            <div className="flex gap-2">
              <button className={secondary} onClick={() => manage('members')}>
                <Icon name="plus" size={16} />
                Add Member
              </button>
              <button
                className={`${iconButton} border border-sage-line bg-white/55 text-brand`}
                aria-label="Project settings"
                title="Project settings"
                onClick={() => manage('settings')}
              >
                <Icon name="settings" size={17} />
              </button>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Issue summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          {
            label: 'Total Issues',
            value: totalIssues,
            icon: 'layers',
            bg: '#dce9dc',
            fg: '#315d47',
            caption: `${added} added this week`,
            sub: 'trend',
          },
          {
            label: 'Open',
            value: counts[0],
            icon: 'circle',
            bg: '#ecf0df',
            fg: '#52643d',
            caption: 'Ready to pick up',
          },
          {
            label: 'In Progress',
            value: counts[1],
            icon: 'progress',
            bg: '#e0eefc',
            fg: '#366caa',
            caption: 'Currently in motion',
          },
          {
            label: 'Closed',
            value: counts[3],
            icon: 'closed',
            bg: '#e2f1e9',
            fg: '#3c795f',
            caption: 'Completed issues',
          },
        ].map((s) => (
          <article key={s.label} className={`${glassPanel} flex items-start gap-3 p-3.5 sm:p-4`}>
            <div
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/75 shadow-[inset_0_1px_0_#ffffffab] sm:size-10"
              style={{ background: s.bg, color: s.fg }}
            >
              <Icon name={s.icon} size={19} />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-muted">{s.label}</h3>
              <div className="mt-0.5 text-[29px] leading-tight font-extrabold tracking-[-.055em]">
                {loading && !dashboard ? '—' : s.value}
              </div>
              <p
                className={`mt-1 flex flex-wrap items-center gap-1 font-semibold ${s.sub ? 'text-[#376653]' : 'text-muted'} max-sm:hidden`}
              >
                {s.sub && <Icon name={s.sub} size={15} />} {s.caption}
              </p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <section className={`${glassPanel} min-w-0 p-5`}>
          <h2 className={heading}>Issue distribution</h2>
          <p className="mt-1 text-muted">Breakdown by workflow status</p>
          <div className="mt-4 grid grid-cols-[minmax(100px,158px)_1fr] items-center gap-3 sm:gap-6">
            <div className="relative aspect-square w-full max-w-[155px]">
              <svg viewBox="0 0 152 152" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="76" cy="76" r="59" fill="none" stroke="#e1ebe2" strokeWidth="16" />
                {counts.map((n, k) => {
                  const total = 2 * Math.PI * 59
                  const length = totalIssues ? (n / totalIssues) * total : 0
                  const start = offset
                  offset += length
                  return length > 0 ? (
                    <circle
                      key={k}
                      cx="76"
                      cy="76"
                      r="59"
                      fill="none"
                      stroke={stageColors[k]}
                      strokeWidth="16"
                      strokeLinecap={length > 22 ? 'round' : 'butt'}
                      strokeDasharray={`${Math.max(length - (length > 22 ? 20 : 2), 1)} ${total}`}
                      strokeDashoffset={-(start + (length > 22 ? 10 : 1))}
                    />
                  ) : null
                })}
              </svg>
              <div className="absolute inset-0 grid content-center justify-items-center">
                <strong className="text-[28px] leading-none font-extrabold tracking-tight">
                  {totalIssues}
                </strong>
                <span className="mt-1 text-xs font-bold text-muted">Total issues</span>
              </div>
            </div>
            <ul className="grid gap-2">
              {stages.map((s, k) => (
                <li
                  key={s}
                  className="flex items-center gap-2 rounded-lg border border-white/75 bg-white/45 px-2.5 py-1.5 sm:px-3"
                >
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: stageColors[k] }}
                  />
                  <span className="flex-1 font-bold text-muted">{s}</span>
                  <strong>{counts[k]}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${glassPanel} min-w-0 p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-x-2">
            <div>
              <h2 className={heading}>Recent activity</h2>
              <p className="mt-1 text-muted">The latest updates from your team</p>
            </div>
            <button className={`${ghost} -mr-2 text-brand`} onClick={() => go('activity')}>
              View activity <Icon name="arrow" size={15} />
            </button>
          </div>
          <div className="mt-2 divide-y divide-line">
            {recent.length ? (
              recent.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  className="flex min-h-13 w-full items-center gap-2.5 rounded-md py-2 text-left hover:bg-mist"
                  onClick={() => open(a.issue.id)}
                >
                  <Avatar person={a.actor} size={32} />
                  <span className="min-w-0 flex-1 text-muted">
                    <strong className="font-extrabold text-ink">
                      {a.actor.name.split(' ')[0]}
                    </strong>{' '}
                    {a.kind === 'comment' ? (
                      <>
                        commented on{' '}
                        <strong className="font-extrabold text-ink">{a.issue.title}</strong>
                      </>
                    ) : a.field === 'status' ? (
                      <>
                        moved <strong className="font-extrabold text-ink">{a.issue.title}</strong>{' '}
                        to {a.newDisplay}
                      </>
                    ) : (
                      <>
                        changed {a.field} on{' '}
                        <strong className="font-extrabold text-ink">{a.issue.title}</strong> from{' '}
                        {a.oldDisplay} to {a.newDisplay}
                      </>
                    )}
                  </span>
                  <time
                    className="shrink-0 text-xs font-bold text-muted"
                    dateTime={a.createdAt}
                    title={exact(a.createdAt)}
                  >
                    {ago(a.createdAt)}
                  </time>
                </button>
              ))
            ) : (
              <p className="py-5 text-muted">
                No updates yet. Issue changes and comments will appear here.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className={`${panel} p-5`}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-x-2">
          <div>
            <h2 className={heading}>My issues</h2>
            <p className="mt-1 text-muted">Issues assigned to you in {project.name}</p>
          </div>
          <button onClick={() => go('mine')} className={`${ghost} -mr-2 text-brand`}>
            View All Issues <Icon name="arrow" size={15} />
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {my.slice(0, 3).map((i) => (
            <button
              key={i.id}
              onClick={() => open(i.id)}
              className="grid min-w-0 gap-2 rounded-[16px] border border-line bg-white/75 p-3.5 text-left hover:border-sage-line hover:bg-white"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-brand">{i.identifier}</span>
                <Status value={apiToStatus[i.status]} />
              </div>
              <strong className="text-[15px] font-extrabold">{i.title}</strong>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                <TypeMark value={apiToType[i.type]} />
                <PriorityMark value={apiToPriority[i.priority]} />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-sm font-bold text-muted">
                <span className="flex items-center gap-1.5">
                  <Icon name="calendar" size={15} />
                  {date(i.dueDate)}
                </span>
                <Avatar person={i.assignee ?? undefined} size={25} />
              </div>
            </button>
          ))}
          {!my.length && (
            <p className="py-2 text-muted">You have no assigned issues in this project.</p>
          )}
        </div>
      </section>
    </div>
  )
}
