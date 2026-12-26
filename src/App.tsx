import { useCallback, useEffect, useRef, useState } from 'react'
import logoUrl from './assets/logo.png'
import { commentsApi } from './api/comments.api'
import { ApiError } from './api/client'
import { filtersApi } from './api/filters.api'
import { issuesApi } from './api/issues.api'
import { notificationsApi } from './api/notifications.api'
import { projectsApi } from './api/projects.api'
import { AuthScreen } from './components/AuthScreen'
import { SettingsView } from './components/SettingsView'
import { useAuth } from './hooks/useAuth'
import {
  ago,
  apiToStatus,
  blank,
  date,
  exact,
  nextAction,
  nextApiStatus,
  priorityToApi,
  stages,
  statusToApi,
  typeToApi,
  type Filters,
  type Kind,
  type Priority,
  type Stage,
} from './tasklyn'
import { AvatarStack, Dashboard } from './tasklyn-dashboard'
import { IssueDetail, IssueForm, IssueList, PageTitle, type IssueFormValues } from './tasklyn-issues'
import {
  Avatar,
  Field,
  Icon,
  Modal,
  Select,
  ghost,
  heading,
  iconButton,
  input,
  panel,
  primary,
  secondary,
} from './tasklyn-ui'
import type {
  ApiComment,
  ApiDashboardResponse,
  ApiHistoryEntry,
  ApiIssue,
  ApiNotification,
  ApiProject,
  ApiSavedFilter,
  PaginatedIssuesResponse,
} from './types/api'

type View = 'overview' | 'mine' | 'issues' | 'projects' | 'saved' | 'team' | 'settings' | 'activity'
type Dialog = 'issue' | 'edit' | 'project' | 'join' | 'members' | 'settings' | 'save' | 'confirm' | 'help' | null

const nav: { id: View; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'mine', label: 'My Issues', icon: 'user' },
  { id: 'issues', label: 'All Issues', icon: 'list' },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'saved', label: 'Saved Filters', icon: 'bookmark' },
  { id: 'team', label: 'Team Members', icon: 'users' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

export default function App() {
  const { user: me, loading: authLoading, login, register, logout, updateProfile } = useAuth()

  const [projects, setProjects] = useState<ApiProject[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [pid, setPid] = useState('')
  const [view, setView] = useState<View>('overview')
  const [detailId, setDetailId] = useState('')

  const [dashboard, setDashboard] = useState<ApiDashboardResponse | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(false)

  const [filters, setFilters] = useState<Filters>(blank)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(8)
  const [issuesData, setIssuesData] = useState<PaginatedIssuesResponse | null>(null)
  const [issuesLoading, setIssuesLoading] = useState(false)

  const [issueDetail, setIssueDetail] = useState<{
    issue: ApiIssue
    comments: ApiComment[]
    history: ApiHistoryEntry[]
  } | null>(null)
  const [transitioning, setTransitioning] = useState(false)

  const [savedFilters, setSavedFilters] = useState<ApiSavedFilter[]>([])
  const [notifications, setNotifications] = useState<ApiNotification[]>([])

  const [dialog, setDialog] = useState<Dialog>(null)
  const [popover, setPopover] = useState<'notifications' | 'profile' | 'workspace' | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null)

  const mobileDialog = useRef<HTMLDialogElement>(null)
  const sidebarToggle = useRef<HTMLButtonElement>(null)
  const sidebarLogo = useRef<HTMLButtonElement>(null)

  const project = projects.find((p) => p.id === pid) || projects[0] || null
  const isOwner = Boolean(project && me && project.members.some((m) => m.userId === me.id && m.role === 'OWNER'))
  const people = project ? project.members.map((m) => m.user) : []
  const labels = project ? project.labels : []
  const unreadCount = notifications.filter((n) => !n.isRead).length

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError })
  }, [])

  const handleApiError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError) {
        showToast(err.message, true)
      } else {
        showToast(fallback, true)
      }
    },
    [showToast],
  )

  const loadProjects = useCallback(async () => {
    if (!me) return
    setProjectsLoading(true)
    try {
      const { projects: list } = await projectsApi.list()
      setProjects(list)
      setPid((prev) => (prev && list.some((p) => p.id === prev) ? prev : list[0]?.id || ''))
    } catch (err) {
      handleApiError(err, 'Failed to load projects.')
    } finally {
      setProjectsLoading(false)
    }
  }, [me, handleApiError])

  const loadNotifications = useCallback(async () => {
    if (!me) return
    try {
      const { notifications: list } = await notificationsApi.list()
      setNotifications(list)
    } catch {
      // Non-blocking background poll
    }
  }, [me])

  const loadDashboard = useCallback(
    async (projectId: string) => {
      setDashboardLoading(true)
      try {
        const data = await projectsApi.dashboard(projectId)
        setDashboard(data)
      } catch (err) {
        handleApiError(err, 'Failed to load project dashboard.')
      } finally {
        setDashboardLoading(false)
      }
    },
    [handleApiError],
  )

  const loadIssues = useCallback(
    async (projectId: string) => {
      setIssuesLoading(true)
      try {
        const res = await issuesApi.list(projectId, {
          status: filters.status ? statusToApi[filters.status as Stage] : undefined,
          priority: filters.priority ? priorityToApi[filters.priority as Priority] : undefined,
          assigneeId:
            view === 'mine' && me ? me.id : filters.assignee ? filters.assignee : undefined,
          labelId: filters.label || undefined,
          type: filters.type ? typeToApi[filters.type as Kind] : undefined,
          search: filters.query.trim() || undefined,
          page,
          limit,
        })
        setIssuesData(res)
      } catch (err) {
        handleApiError(err, 'Failed to load issues.')
      } finally {
        setIssuesLoading(false)
      }
    },
    [filters, page, limit, view, me, handleApiError],
  )

  const loadSavedFilters = useCallback(
    async (projectId: string) => {
      try {
        const { savedFilters: list } = await filtersApi.list(projectId)
        setSavedFilters(list)
      } catch (err) {
        handleApiError(err, 'Failed to load saved filters.')
      }
    },
    [handleApiError],
  )

  const loadIssueDetail = useCallback(
    async (projectId: string, issueId: string) => {
      try {
        const data = await issuesApi.get(projectId, issueId)
        setIssueDetail(data)
      } catch (err) {
        handleApiError(err, 'Failed to load issue details.')
        setDetailId('')
      }
    },
    [handleApiError],
  )

  useEffect(() => {
    if (!me) {
      setProjects([])
      setDashboard(null)
      setIssuesData(null)
      setIssueDetail(null)
      setSavedFilters([])
      setNotifications([])
      return
    }
    void loadProjects()
    void loadNotifications()
  }, [me, loadProjects, loadNotifications])

  useEffect(() => {
    if (!me || !project) return
    if (view === 'overview' || view === 'activity') {
      void loadDashboard(project.id)
    } else if (view === 'issues' || view === 'mine') {
      void loadIssues(project.id)
    } else if (view === 'saved') {
      void loadSavedFilters(project.id)
    }
  }, [me, project, view, loadDashboard, loadIssues, loadSavedFilters])

  useEffect(() => {
    if (!me || !project || !detailId) {
      setIssueDetail(null)
      return
    }
    void loadIssueDetail(project.id, detailId)
  }, [me, project, detailId, loadIssueDetail])

  useEffect(() => {
    if (!me) return
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      void loadNotifications()
      if (project) {
        if (detailId) void loadIssueDetail(project.id, detailId)
        else if (view === 'overview' || view === 'activity') void loadDashboard(project.id)
        else if (view === 'issues' || view === 'mine') void loadIssues(project.id)
      }
    }
    const id = window.setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [me, project, detailId, view, loadNotifications, loadIssueDetail, loadDashboard, loadIssues])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    const d = mobileDialog.current
    if (mobile && !d?.open) d?.showModal()
    else if (!mobile && d?.open) d.close()
  }, [mobile])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopover(null)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  if (authLoading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas text-muted">
        <p className="font-extrabold">Loading Tasklyn…</p>
      </div>
    )
  }

  if (!me) {
    return <AuthScreen onLogin={login} onRegister={register} />
  }

  function go(v: View) {
    setView(v)
    setDetailId('')
    setMobile(false)
    setPopover(null)
    if (v === 'issues' || v === 'mine') {
      setFilters(blank)
      setPage(1)
    }
    window.scrollTo(0, 0)
  }

  function openIssue(issueId: string, targetProjectId?: string) {
    if (targetProjectId && targetProjectId !== pid) {
      setPid(targetProjectId)
    }
    setDetailId(issueId)
    setPopover(null)
    window.scrollTo(0, 0)
  }

  function selectProject(id: string) {
    setPid(id)
    setDetailId('')
    setFilters(blank)
    setPage(1)
    setPopover(null)
  }

  async function saveIssue(v: IssueFormValues) {
    if (!project) return
    if (dialog === 'edit' && issueDetail) {
      const updated = await issuesApi.update(project.id, issueDetail.issue.id, {
        title: v.title,
        description: v.description,
        descriptionImages: v.descriptionImages ?? null,
        type: typeToApi[v.type],
        priority: priorityToApi[v.priority],
        assigneeId: v.assigneeId || null,
        labelIds: v.labelIds,
        dueDate: v.dueDate || null,
        expectedUpdatedAt: issueDetail.issue.updatedAt,
      })
      setIssueDetail((prev) =>
        prev ? { ...prev, issue: updated.issue, history: updated.history } : null,
      )
      showToast('Issue updated.')
    } else {
      const { issue: created } = await issuesApi.create(project.id, {
        title: v.title,
        description: v.description,
        descriptionImages: v.descriptionImages,
        type: typeToApi[v.type],
        priority: priorityToApi[v.priority],
        assigneeId: v.assigneeId || null,
        labelIds: v.labelIds,
        dueDate: v.dueDate || null,
      })
      openIssue(created.id)
      showToast('Issue created.')
    }
    setDialog(null)
    void loadDashboard(project.id)
    if (view === 'issues' || view === 'mine') void loadIssues(project.id)
  }

  async function advanceIssue(confirm = false) {
    if (!project || !issueDetail || transitioning) return
    const currentStatus = issueDetail.issue.status
    const stageIdx = stages.indexOf(apiToStatus[currentStatus])
    if (stageIdx >= 2 && !confirm) {
      setDialog('confirm')
      return
    }
    const targetStatus = nextApiStatus[currentStatus]
    setTransitioning(true)
    try {
      const updated = await issuesApi.transition(
        project.id,
        issueDetail.issue.id,
        targetStatus,
      )
      setIssueDetail((prev) =>
        prev ? { ...prev, issue: updated.issue, history: updated.history } : null,
      )
      setDialog(null)
      showToast(`Issue moved to ${apiToStatus[targetStatus]}.`)
      void loadDashboard(project.id)
    } catch (err) {
      setDialog(null)
      handleApiError(err, 'Could not transition issue status.')
      void loadIssueDetail(project.id, issueDetail.issue.id)
    } finally {
      setTransitioning(false)
    }
  }

  async function addComment(content: string) {
    if (!project || !issueDetail) return
    try {
      const { comment } = await commentsApi.create(project.id, issueDetail.issue.id, content)
      setIssueDetail((prev) =>
        prev ? { ...prev, comments: [...prev.comments, comment] } : null,
      )
      showToast('Comment posted.')
    } catch (err) {
      handleApiError(err, 'Failed to post comment.')
    }
  }

  async function editComment(commentId: string, content: string) {
    if (!project || !issueDetail) return
    try {
      const { comment } = await commentsApi.update(
        project.id,
        issueDetail.issue.id,
        commentId,
        content,
      )
      setIssueDetail((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.map((c) => (c.id === commentId ? comment : c)),
            }
          : null,
      )
      showToast('Comment updated.')
    } catch (err) {
      handleApiError(err, 'Failed to update comment.')
    }
  }

  async function deleteComment(commentId: string) {
    if (!project || !issueDetail) return
    try {
      await commentsApi.delete(project.id, issueDetail.issue.id, commentId)
      setIssueDetail((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.filter((c) => c.id !== commentId),
            }
          : null,
      )
      showToast('Comment deleted.')
    } catch (err) {
      handleApiError(err, 'Failed to delete comment.')
    }
  }

  function applySavedFilter(s: ApiSavedFilter) {
    setPid(s.projectId)
    setView('issues')
    setDetailId('')
    setPage(1)
    setFilters({
      query: s.filters.query || '',
      status:
        s.filters.status && s.filters.status in apiToStatus
          ? apiToStatus[s.filters.status as keyof typeof apiToStatus]
          : s.filters.status || '',
      priority: s.filters.priority
        ? s.filters.priority.charAt(0) + s.filters.priority.slice(1).toLowerCase()
        : '',
      assignee: s.filters.assignee || '',
      label: s.filters.label || '',
      type: s.filters.type
        ? s.filters.type.charAt(0) + s.filters.type.slice(1).toLowerCase()
        : '',
    })
  }

  const currentLabel =
    issueDetail?.issue.identifier ||
    (view === 'activity' ? 'Activity' : nav.find((n) => n.id === view)?.label)
  const toggle = (p: typeof popover) => setPopover((old) => (old === p ? null : p))

  function toggleSidebar() {
    setCollapsed((value) => !value)
    setPopover(null)
    requestAnimationFrame(() => {
      ;(collapsed ? sidebarLogo : sidebarToggle).current?.focus()
    })
  }

  const sidebar = (compact: boolean, inDrawer = false) => (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-x-hidden overflow-y-auto px-3.5 py-4">
      <div
        className={`flex min-h-11 items-center ${compact ? 'justify-center' : 'justify-between gap-1'}`}
      >
        {!compact && (
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              ref={inDrawer ? undefined : sidebarLogo}
              className={`${iconButton} hover:bg-sage`}
              aria-label={inDrawer ? 'Close navigation drawer' : 'Collapse sidebar using Tasklyn icon'}
              aria-controls={inDrawer ? 'mobile-sidebar' : 'desktop-sidebar'}
              aria-expanded={true}
              title={inDrawer ? 'Close navigation' : 'Collapse sidebar'}
              onClick={() => {
                if (inDrawer) {
                  setMobile(false)
                  setPopover(null)
                } else {
                  toggleSidebar()
                }
              }}
            >
              <img
                src={logoUrl}
                alt="Tasklyn logo"
                className="size-9 rounded-[12px] object-cover shadow-[0_3px_6px_#244d3b30]"
              />
            </button>
            <button
              type="button"
              className="min-h-11 rounded-xl text-[22px] font-extrabold tracking-[-.07em] text-brand"
              onClick={() => go('overview')}
            >
              Tasklyn<span className="text-brand-hover">.</span>
            </button>
          </div>
        )}
        {compact && !inDrawer && (
          <button
            type="button"
            ref={sidebarToggle}
            className={iconButton}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            aria-controls="desktop-sidebar"
            aria-expanded={false}
            onClick={toggleSidebar}
          >
            <Icon name="panel" size={18} className="rotate-180" />
          </button>
        )}
        {inDrawer && (
          <button
            type="button"
            className={iconButton}
            aria-label="Close navigation"
            onClick={() => {
              setMobile(false)
              setPopover(null)
            }}
          >
            <Icon name="x" />
          </button>
        )}
      </div>

      {!compact && (
        <div className="flex min-h-14 w-full items-center gap-2.5 rounded-[15px] border border-line bg-white/70 p-2 text-left">
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-sage font-extrabold text-brand">
            {project ? project.identifier.slice(0, 2) : 'T'}
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate font-extrabold">
              {project ? project.name : 'No Project'}
            </strong>
            <span className="block text-sm text-muted">Workspace</span>
          </span>
        </div>
      )}

      <nav aria-label="Main navigation" className="grid gap-1">
        {!compact && (
          <p className="px-2 pt-1 pb-1 text-xs font-extrabold tracking-[.12em] text-muted uppercase">
            Workspace
          </p>
        )}
        {nav.map((n) => (
          <button
            key={n.id}
            aria-label={n.label}
            title={compact ? n.label : undefined}
            aria-current={n.id === view ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-extrabold ${compact ? 'justify-center px-0' : ''} ${n.id === view ? 'bg-brand text-white shadow-[0_3px_8px_#244d3b24]' : 'text-muted hover:bg-sage hover:text-brand'}`}
            onClick={() => go(n.id)}
          >
            <Icon name={n.icon} size={18} />
            {!compact && n.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto grid gap-2">
        <button
          title="Profile settings"
          className={`flex min-h-12 items-center gap-2 rounded-[14px] border border-white bg-white/65 p-1.5 text-left hover:bg-white ${compact ? 'justify-center' : ''}`}
          onClick={() => go('settings')}
        >
          <Avatar person={me} size={34} />
          {!compact && (
            <>
              <span className="min-w-0 flex-1">
                <strong className="block truncate font-extrabold">{me.name}</strong>
                <span className="text-muted">{isOwner ? 'Project owner' : 'Member'}</span>
              </span>
              <Icon name="chevron" className="text-muted" size={15} />
            </>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div
      className={`min-h-dvh bg-[radial-gradient(ellipse_at_4%_25%,#e0e9d9_0%,transparent_45%),radial-gradient(ellipse_at_85%_56%,#d8ece2_0%,transparent_50%),radial-gradient(ellipse_at_20%_92%,#dae8d8_0%,transparent_45%)] bg-fixed md:grid motion-safe:md:transition-[grid-template-columns] motion-safe:md:duration-200 ${collapsed ? 'md:grid-cols-[76px_minmax(0,1fr)]' : 'md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[234px_minmax(0,1fr)]'}`}
    >
      <aside
        id="desktop-sidebar"
        className="sticky top-0 hidden h-dvh border-r border-white/85 bg-white/35 shadow-[inset_-1px_0_0_#ffffff40] backdrop-blur-xl md:block"
      >
        {sidebar(collapsed)}
      </aside>

      <dialog
        id="mobile-sidebar"
        ref={mobileDialog}
        aria-label="Navigation drawer"
        onCancel={(e) => {
          e.preventDefault()
          setMobile(false)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setMobile(false)
        }}
        className="m-0 h-dvh max-h-none w-[min(84vw,300px)] max-w-none rounded-r-[24px] bg-mist text-ink shadow-xl backdrop:bg-ink/40 md:hidden"
      >
        {mobile && sidebar(false, true)}
      </dialog>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-white/85 bg-surface/70 shadow-[0_3px_14px_#244d3b09] backdrop-blur-xl">
          <div className="mx-auto flex min-h-[68px] max-w-[1550px] items-center gap-1.5 px-3 sm:gap-2.5 sm:px-6 xl:px-8">
            <button
              type="button"
              className={`${iconButton} md:hidden`}
              aria-label="Open navigation"
              aria-controls="mobile-sidebar"
              aria-expanded={mobile}
              onClick={() => setMobile(true)}
            >
              <Icon name="menu" />
            </button>

            <div
              aria-label="Breadcrumb"
              className="mr-auto flex min-w-0 items-center gap-1.5 font-extrabold text-muted"
            >
              <button
                className="hidden min-h-11 shrink-0 items-center rounded-lg hover:text-brand lg:inline-flex"
                onClick={() => go('projects')}
              >
                Projects
              </button>
              <Icon name="chevron" size={13} className="hidden lg:block" />
              <button
                className="min-h-11 min-w-0 truncate rounded-lg text-ink hover:text-brand"
                onClick={() => go('overview')}
              >
                {project?.name || 'Tasklyn'}
              </button>
              <Icon name="chevron" size={13} className="hidden xl:block" />
              <span className="hidden truncate xl:block">{currentLabel}</span>
            </div>

            <div className="relative">
              <button
                className={`${iconButton} relative`}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={popover === 'notifications'}
                onClick={() => toggle('notifications')}
              >
                <Icon name="bell" size={19} />
                {unreadCount > 0 && (
                  <span className="absolute top-2.5 right-2.5 size-2 rounded-full border border-white bg-brand-hover" />
                )}
              </button>
              {popover === 'notifications' && (
                <div className="fixed top-16 right-2 z-30 w-[min(92vw,360px)] rounded-2xl border border-line bg-white p-2 shadow-xl sm:absolute sm:top-12 sm:right-0">
                  <div className="flex items-center justify-between gap-2 px-2">
                    <h2 className={heading}>Notifications</h2>
                    <button
                      className={ghost}
                      disabled={!unreadCount}
                      onClick={async () => {
                        try {
                          await notificationsApi.markAllRead()
                          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                        } catch (err) {
                          handleApiError(err, 'Failed to mark notifications read.')
                        }
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-line overflow-y-auto">
                    {notifications.length ? (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          className={`flex min-h-14 w-full items-start gap-2 rounded-lg p-2.5 text-left hover:bg-mint ${!n.isRead ? 'bg-mist' : ''}`}
                          onClick={async () => {
                            if (!n.isRead) {
                              void notificationsApi.markRead(n.id)
                              setNotifications((prev) =>
                                prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)),
                              )
                            }
                            openIssue(n.issue.id, n.issue.projectId)
                          }}
                        >
                          <span
                            className={`mt-1.5 size-2 shrink-0 rounded-full ${!n.isRead ? 'bg-brand-hover' : 'bg-transparent'}`}
                          />
                          <span className="grid gap-0.5">
                            <strong>{n.message}</strong>
                            <time
                              className="text-muted"
                              dateTime={n.createdAt}
                              title={exact(n.createdAt)}
                            >
                              {ago(n.createdAt)}
                            </time>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="p-3 text-muted">
                        You’re all caught up. Mentions and issue updates will appear here.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              className={`${iconButton} hidden lg:inline-flex`}
              aria-label="Help"
              onClick={() => {
                setPopover(null)
                setDialog('help')
              }}
            >
              <Icon name="help" size={19} />
            </button>

            <div className="relative">
              <button
                className={iconButton}
                aria-label="Profile menu"
                aria-expanded={popover === 'profile'}
                onClick={() => toggle('profile')}
              >
                <Avatar person={me} size={31} />
              </button>
              {popover === 'profile' && (
                <div className="absolute top-12 right-0 z-30 grid w-60 gap-1 rounded-2xl border border-line bg-white p-2 shadow-xl">
                  <div className="border-b border-line px-2 py-2">
                    <strong className="block truncate">{me.name}</strong>
                    <span className="block truncate text-xs text-muted">{me.email}</span>
                  </div>
                  <button
                    className={`${ghost} justify-start`}
                    onClick={() => go('settings')}
                  >
                    <Icon name="settings" size={16} />
                    Account Settings
                  </button>
                  <button
                    className={`${ghost} justify-start text-[#943b36] hover:bg-[#fbe9e6] hover:text-[#79312c]`}
                    onClick={() => void logout()}
                  >
                    <Icon name="x" size={16} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {project && (
              <button
                className={`${primary} px-2.5 sm:px-3.5`}
                aria-label="Create Issue"
                onClick={() => {
                  setPopover(null)
                  setDialog('issue')
                }}
              >
                <Icon name="plus" size={18} />
                <span className="hidden sm:inline">Create Issue</span>
                <span className="sm:hidden">Issue</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1550px] px-3.5 pt-5 pb-8 sm:px-6 xl:px-8 xl:pt-6">
          {detailId && issueDetail ? (
            <IssueDetail
              key={issueDetail.issue.id}
              issue={issueDetail.issue}
              comments={issueDetail.comments}
              history={issueDetail.history}
              people={people}
              me={me}
              transitioning={transitioning}
              onBack={() => {
                setDetailId('')
                window.scrollTo(0, 0)
              }}
              onEdit={() => setDialog('edit')}
              onAdvance={() => void advanceIssue()}
              onComment={addComment}
              onEditComment={editComment}
              onDeleteComment={deleteComment}
            />
          ) : view === 'projects' ? (
            <div className="grid gap-5">
              <PageTitle
                title="Projects"
                description="Manage your workspace projects and their members."
              >
                <div className="flex flex-wrap gap-2">
                  <button className={secondary} onClick={() => setDialog('join')}>
                    <Icon name="users" size={17} />
                    Join Project
                  </button>
                  <button className={primary} onClick={() => setDialog('project')}>
                    <Icon name="plus" size={17} />
                    Create Project
                  </button>
                </div>
              </PageTitle>
              <div className="grid gap-4 lg:grid-cols-2">
                {projects.map((p) => {
                  const isCurrent = p.id === project?.id
                  return (
                    <article
                      key={p.id}
                      className={`${panel} grid gap-3 p-5 ${isCurrent ? 'border-sage-line ring-2 ring-brand/20' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage font-extrabold text-brand">
                            {p.identifier}
                          </span>
                          <div>
                            <h2 className={heading}>{p.name}</h2>
                            <p className="text-muted">{p.description || 'No description'}</p>
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold text-brand">
                            <Icon name="check" size={13} />
                            Current
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-muted">
                        <AvatarStack users={p.members.map((m) => m.user)} />
                        <span>{p._count?.issues ?? 0} issues</span>
                      </div>
                      <p className="text-muted">
                        <strong className="text-ink">{p.owner.name}</strong> · Project ID:{' '}
                        <code className="rounded bg-mist px-1.5 py-0.5 font-extrabold text-brand">
                          {p.identifier}
                        </code>{' '}
                        · Created {date(p.createdAt)}
                      </p>
                      <button
                        className={`${secondary} justify-self-start`}
                        onClick={() => {
                          selectProject(p.id)
                          go('overview')
                        }}
                      >
                        View project <Icon name="arrow" size={16} />
                      </button>
                    </article>
                  )
                })}
                {!projectsLoading && projects.length === 0 && (
                  <p className="text-muted">You do not belong to any projects yet.</p>
                )}
              </div>
            </div>
          ) : view === 'saved' ? (
            <div className="grid gap-5">
              <PageTitle
                title="Saved Filters"
                description="Jump back to the issue views you use most."
              >
                {project && (
                  <button className={primary} onClick={() => setDialog('save')}>
                    <Icon name="bookmark" size={16} />
                    Save Current Filter
                  </button>
                )}
              </PageTitle>
              <div className="grid gap-4 lg:grid-cols-2">
                {savedFilters.map((s) => (
                  <article key={s.id} className={`${panel} grid gap-3 p-5`}>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className={heading}>{s.name}</h2>
                      <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold text-brand">
                        {project?.identifier}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(s.filters)
                        .filter(([, val]) => val)
                        .map(([k, val]) => (
                          <span
                            key={k}
                            className="rounded-md bg-mist px-2 py-1 font-bold text-muted"
                          >
                            {k}:{' '}
                            {k === 'assignee'
                              ? people.find((u) => u.id === val)?.name || val
                              : k === 'label'
                                ? labels.find((l) => l.id === val)?.name || val
                                : val}
                          </span>
                        ))}
                      {!Object.values(s.filters).some(Boolean) && (
                        <span className="text-muted">All project issues</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button className={secondary} onClick={() => applySavedFilter(s)}>
                        Apply filter
                        <Icon name="arrow" size={16} />
                      </button>
                      <button
                        className={ghost}
                        onClick={async () => {
                          if (!project) return
                          try {
                            await filtersApi.delete(project.id, s.id)
                            setSavedFilters((prev) => prev.filter((x) => x.id !== s.id))
                            showToast('Saved filter removed.')
                          } catch (err) {
                            handleApiError(err, 'Failed to delete saved filter.')
                          }
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
                {savedFilters.length === 0 && (
                  <p className="text-muted">No saved filters in this project yet.</p>
                )}
              </div>
            </div>
          ) : view === 'team' ? (
            <div className="grid gap-5">
              <PageTitle
                title="Team Members"
                description={
                  project ? `Members collaborating in ${project.name}.` : 'See who works on your projects.'
                }
              >
                {isOwner && (
                  <button className={primary} onClick={() => setDialog('members')}>
                    <Icon name="plus" size={17} />
                    Add Member
                  </button>
                )}
              </PageTitle>
              <div
                className={`${panel} overflow-x-auto`}
                tabIndex={0}
                role="region"
                aria-label="Team members"
              >
                <table className="w-full min-w-[690px] text-left">
                  <thead className="bg-[#e9edf5] text-muted">
                    <tr>
                      {['Name', 'Email', 'Role', 'Join date'].map((x) => (
                        <th key={x} className="px-4 py-3">
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {project?.members.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-3 font-extrabold">
                          <span className="flex items-center gap-2">
                            <Avatar person={m.user} />
                            {m.user.name}
                          </span>
                        </td>
                        <td className="px-4 py-3">{m.user.email}</td>
                        <td className="px-4 py-3">
                          {m.role === 'OWNER' ? 'Owner' : 'Member'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">{date(m.joinedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {isOwner && (
                <button
                  className={`${secondary} justify-self-start`}
                  onClick={() => setDialog('members')}
                >
                  Manage project members
                </button>
              )}
            </div>
          ) : view === 'settings' ? (
            <SettingsView
              me={me}
              project={project}
              isOwner={isOwner}
              onUpdateProfile={updateProfile}
              onProjectUpdated={(updated) => {
                setProjects((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
              }}
              onProjectDeleted={(deletedId) => {
                setProjects((prev) => {
                  const remaining = prev.filter((x) => x.id !== deletedId)
                  setPid(remaining[0]?.id || '')
                  return remaining
                })
                go('projects')
              }}
              onLogout={logout}
              onToast={showToast}
            />
          ) : !project ? (
            <div className="grid gap-4">
              <PageTitle
                title={projectsLoading ? 'Loading workspace…' : 'No projects yet'}
                description={
                  projectsLoading
                    ? 'Fetching your projects from the server.'
                    : 'Create a project or join an existing one with its Project ID.'
                }
              />
              {!projectsLoading && (
                <div className="flex flex-wrap gap-2">
                  <button
                    className={primary}
                    onClick={() => setDialog('project')}
                  >
                    <Icon name="plus" size={17} />
                    Create Project
                  </button>
                  <button
                    className={secondary}
                    onClick={() => setDialog('join')}
                  >
                    <Icon name="users" size={17} />
                    Join Project
                  </button>
                </div>
              )}
            </div>
          ) : view === 'overview' ? (
            <Dashboard
              project={project}
              dashboard={dashboard}
              loading={dashboardLoading}
              manage={setDialog}
              open={(id) => openIssue(id)}
              go={go}
              canManage={isOwner}
            />
          ) : view === 'activity' ? (
            <div className="grid gap-5">
              <PageTitle
                title="Recent activity"
                description={`Issue changes and comments in ${project.name}.`}
              />
              <section className={`${panel} divide-y divide-line p-4`}>
                {dashboard?.recentActivity.length ? (
                  dashboard.recentActivity.map((a) => (
                    <button
                      key={a.id}
                      className="flex min-h-14 w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-mist"
                      onClick={() => openIssue(a.issue.id)}
                    >
                      <Avatar person={a.actor} />
                      <span className="flex-1">
                        <strong>{a.actor.name}</strong>{' '}
                        {a.kind === 'comment'
                          ? 'commented'
                          : `changed ${a.field} from ${a.oldDisplay} to ${a.newDisplay}`}{' '}
                        on <strong>{a.issue.title}</strong>
                      </span>
                      <time className="text-muted" dateTime={a.createdAt}>
                        {exact(a.createdAt)}
                      </time>
                    </button>
                  ))
                ) : (
                  <p className="p-3 text-muted">There is no project activity yet.</p>
                )}
              </section>
            </div>
          ) : (
            <IssueList
              key={`${view}-${project.id}`}
              mine={view === 'mine'}
              data={issuesData}
              loading={issuesLoading}
              project={project}
              people={people}
              labels={labels}
              filters={filters}
              page={page}
              limit={limit}
              setPage={setPage}
              setLimit={setLimit}
              setFilter={(k, v) => setFilters((f) => ({ ...f, [k]: v }))}
              reset={() => setFilters(blank)}
              save={() => setDialog('save')}
              open={(id) => openIssue(id)}
              create={() => setDialog('issue')}
            />
          )}
        </main>
      </div>

      {(dialog === 'issue' || dialog === 'edit') && project && (
        <IssueForm
          issue={dialog === 'edit' ? issueDetail?.issue : undefined}
          people={people}
          labels={labels}
          onClose={() => setDialog(null)}
          onSave={saveIssue}
        />
      )}

      {dialog === 'confirm' && issueDetail && (
        <Modal
          title={`${nextAction[stages.indexOf(apiToStatus[issueDetail.issue.status])]}?`}
          onClose={() => setDialog(null)}
        >
          <p className="mb-5 text-muted">
            {issueDetail.issue.status === 'CLOSED'
              ? `Reopen ${issueDetail.issue.identifier} and move it back to Open?`
              : `Close ${issueDetail.issue.identifier} and mark it as completed?`}
          </p>
          <div className="flex justify-end gap-2">
            <button className={secondary} onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button
              className={primary}
              disabled={transitioning}
              onClick={() => void advanceIssue(true)}
            >
              {nextAction[stages.indexOf(apiToStatus[issueDetail.issue.status])]}
            </button>
          </div>
        </Modal>
      )}

      {dialog === 'save' && project && (
        <NameFilter
          onClose={() => setDialog(null)}
          onSave={async (name) => {
            try {
              const { savedFilter } = await filtersApi.create(project.id, {
                name,
                filters: {
                  ...filters,
                  assignee: view === 'mine' ? me.id : filters.assignee,
                },
              })
              setSavedFilters((prev) => [...prev, savedFilter])
              setDialog(null)
              showToast('Filter saved.')
            } catch (err) {
              handleApiError(err, 'Failed to save filter.')
            }
          }}
        />
      )}

      {(dialog === 'project' || (dialog === 'settings' && isOwner && project)) && (
        <ProjectForm
          project={dialog === 'settings' ? project ?? undefined : undefined}
          onClose={() => setDialog(null)}
          onSave={async (payload) => {
            if (dialog === 'settings' && project) {
              const { project: updated } = await projectsApi.update(project.id, {
                name: payload.name,
                description: payload.description,
              })
              setProjects((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
              showToast('Project updated.')
            } else {
              const { project: created } = await projectsApi.create({
                name: payload.name,
                identifier: payload.identifier,
                description: payload.description,
              })
              setProjects((prev) => [...prev, created])
              selectProject(created.id)
              go('overview')
              showToast('Project created.')
            }
            setDialog(null)
          }}
        />
      )}

      {dialog === 'join' && (
        <JoinProjectModal
          onClose={() => setDialog(null)}
          onJoined={(joined) => {
            setProjects((prev) => [...prev, joined])
            selectProject(joined.id)
            go('overview')
            showToast(`Joined ${joined.name}.`)
            setDialog(null)
          }}
        />
      )}

      {dialog === 'members' && project && isOwner && (
        <MembersModal
          project={project}
          onClose={() => setDialog(null)}
          onAdded={(member) => {
            setProjects((prev) =>
              prev.map((p) =>
                p.id === project.id ? { ...p, members: [...p.members, member] } : p,
              ),
            )
            showToast('Member added.')
          }}
          onRemoved={(userId) => {
            setProjects((prev) =>
              prev.map((p) =>
                p.id === project.id
                  ? { ...p, members: p.members.filter((m) => m.userId !== userId) }
                  : p,
              ),
            )
            showToast('Member removed.')
          }}
        />
      )}

      {dialog === 'help' && (
        <Modal title="Navigation guide" onClose={() => setDialog(null)}>
          <div className="grid gap-3 text-sm text-muted">
            <ul className="grid gap-2">
              <li><strong className="text-ink">Overview</strong> — Project summary, status chart, and recent team activity.</li>
              <li><strong className="text-ink">My Issues</strong> — Issues assigned to you in the active project.</li>
              <li><strong className="text-ink">All Issues</strong> — Search by ID/title/description and filter by status, priority, assignee, or label.</li>
              <li><strong className="text-ink">Projects</strong> — Switch between projects or create a new one.</li>
              <li><strong className="text-ink">Saved Filters</strong> — Reapply or remove your saved issue filter presets.</li>
              <li><strong className="text-ink">Team Members</strong> — View teammates (owners can add or remove members).</li>
              <li><strong className="text-ink">Settings</strong> — Update your profile, project details, and labels.</li>
            </ul>
            <div className="border-t border-line pt-2.5 text-xs">
              <strong className="text-ink">Quick tips:</strong> Use <strong>Create Issue</strong> in the top bar anytime, advance statuses along <strong>Open → In Progress → In Review → Closed</strong>, and type <code>@</code> in comments to notify teammates.
            </div>
          </div>
        </Modal>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed right-3 bottom-4 z-40 flex max-w-[calc(100%-24px)] items-center gap-2 rounded-xl px-4 py-3 font-bold text-white shadow-lg ${toast.isError ? 'bg-[#943b36]' : 'bg-brand'}`}
        >
          <Icon name={toast.isError ? 'x' : 'check'} size={17} />
          {toast.message}
        </div>
      )}
    </div>
  )
}

function NameFilter({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (name: string) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  return (
    <Modal title="Save current filter" onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!name.trim() || saving) return
          setSaving(true)
          try {
            await onSave(name.trim())
          } finally {
            setSaving(false)
          }
        }}
      >
        <Field label="Filter name">
          <input
            autoFocus
            required
            className={input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bugs awaiting review"
            maxLength={80}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={onClose}>
            Cancel
          </button>
          <button className={primary} disabled={!name.trim() || saving}>
            {saving ? 'Saving…' : 'Save Filter'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ProjectForm({
  project,
  onClose,
  onSave,
}: {
  project?: ApiProject
  onClose: () => void
  onSave: (p: { name: string; identifier: string; description: string }) => Promise<void>
}) {
  const [name, setName] = useState(project?.name || '')
  const [description, setDescription] = useState(project?.description || '')
  const [identifier, setIdentifier] = useState(project?.identifier || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  return (
    <Modal title={project ? 'Project settings' : 'Create project'} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (saving) return
          if (!name.trim()) {
            setError('Enter a project name.')
            return
          }
          if (!project && !/^[A-Z][A-Z0-9]{1,5}$/.test(identifier)) {
            setError(
              'Choose a unique identifier with 2–6 letters or numbers, starting with a letter.',
            )
            return
          }
          setError('')
          setSaving(true)
          try {
            await onSave({
              name: name.trim(),
              identifier,
              description: description.trim(),
            })
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save project.')
          } finally {
            setSaving(false)
          }
        }}
      >
        <Field label="Project name">
          <input
            className={input}
            autoFocus
            required
            maxLength={70}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Description">
          <textarea
            className={input}
            rows={2}
            maxLength={220}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field label="Project identifier">
          <input
            className={input}
            required
            disabled={!!project}
            maxLength={6}
            placeholder="PP"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
          />
        </Field>
        {error && (
          <p role="alert" className="font-bold text-[#9c353b]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={onClose}>
            Cancel
          </button>
          <button className={primary} disabled={saving}>
            {saving ? 'Saving…' : project ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function MembersModal({
  project,
  onClose,
  onAdded,
  onRemoved,
}: {
  project: ApiProject
  onClose: () => void
  onAdded: (member: ApiProject['members'][number]) => void
  onRemoved: (userId: string) => void
}) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'MEMBER' | 'OWNER'>('MEMBER')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <Modal title="Project members" onClose={onClose}>
      <div className="grid gap-4">
        <ul className="divide-y divide-line">
          {project.members.map((m) => (
            <li key={m.id} className="flex min-h-12 items-center gap-2">
              <Avatar person={m.user} size={27} />
              <div className="min-w-0 flex-1">
                <strong className="block truncate">{m.user.name}</strong>
                <span className="block truncate text-xs text-muted">{m.user.email}</span>
              </div>
              {m.role === 'OWNER' ? (
                <span className="text-muted">Owner</span>
              ) : (
                <button
                  className={ghost}
                  disabled={busy}
                  aria-label={`Remove ${m.user.name}`}
                  onClick={async () => {
                    setError('')
                    setBusy(true)
                    try {
                      await projectsApi.removeMember(project.id, m.userId)
                      onRemoved(m.userId)
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Failed to remove member.')
                    } finally {
                      setBusy(false)
                    }
                  }}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>

        <form
          className="grid gap-3 border-t border-line pt-3"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!email.trim() || busy) return
            setError('')
            setBusy(true)
            try {
              const { member } = await projectsApi.addMember(project.id, {
                email: email.trim(),
                role,
              })
              onAdded(member)
              setEmail('')
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Could not add member.')
            } finally {
              setBusy(false)
            }
          }}
        >
          <h3 className={heading}>Add registered teammate</h3>
          <p className="text-muted">
            Enter the email address of a registered Tasklyn user to add them to {project.name}.
          </p>
          <Field label="Email">
            <input
              type="email"
              required
              placeholder="teammate@tasklyn.demo"
              value={email}
              className={input}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Role">
            <Select
              value={role}
              options={[
                ['MEMBER', 'Member'],
                ['OWNER', 'Owner'],
              ]}
              onChange={(v) => setRole(v as 'MEMBER' | 'OWNER')}
            />
          </Field>
          {error && (
            <p role="alert" className="font-bold text-[#9c353b]">
              {error}
            </p>
          )}
          <button
            className={`${primary} justify-self-start`}
            disabled={!email.trim() || busy}
          >
            {busy ? 'Adding…' : 'Add Member'}
          </button>
        </form>
      </div>
    </Modal>
  )
}

function JoinProjectModal({
  onClose,
  onJoined,
}: {
  onClose: () => void
  onJoined: (project: ApiProject) => void
}) {
  const [projectId, setProjectId] = useState('')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  return (
    <Modal title="Join project" onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!projectId.trim() || joining) return
          setError('')
          setJoining(true)
          try {
            const { project } = await projectsApi.join(projectId.trim())
            onJoined(project)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not join project.')
          } finally {
            setJoining(false)
          }
        }}
      >
        <p className="text-muted">
          Enter the Project ID shared by a teammate (for example, <code>PP</code> or <code>DS</code>)
          to join as a member.
        </p>
        <Field label="Project ID">
          <input
            autoFocus
            required
            className={input}
            placeholder="e.g. PP"
            maxLength={64}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          />
        </Field>
        {error && (
          <p role="alert" className="font-bold text-[#9c353b]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={onClose}>
            Cancel
          </button>
          <button className={primary} disabled={!projectId.trim() || joining}>
            {joining ? 'Joining…' : 'Join Project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
