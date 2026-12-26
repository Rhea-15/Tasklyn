import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { projectsApi } from '../api/projects.api'
import { PageTitle } from '../tasklyn-issues'
import {
  Avatar,
  Field,
  Icon,
  Modal,
  ghost,
  heading,
  input,
  panel,
  primary,
  secondary,
} from '../tasklyn-ui'
import type { ApiProject, ApiUser } from '../types/api'

interface SettingsViewProps {
  me: ApiUser
  project: ApiProject | null
  isOwner: boolean
  onUpdateProfile: (input: { name?: string; email?: string }) => Promise<ApiUser>
  onProjectUpdated: (project: ApiProject) => void
  onProjectDeleted: (projectId: string) => void
  onLogout: () => Promise<void>
  onToast: (message: string, isError?: boolean) => void
}

const PRESET_COLOURS = ['#244d3b', '#366caa', '#823e2d', '#92651b', '#3c795f', '#52645a']

export function SettingsView({
  me,
  project,
  isOwner,
  onUpdateProfile,
  onProjectUpdated,
  onProjectDeleted,
  onLogout,
  onToast,
}: SettingsViewProps) {
  const [name, setName] = useState(me.name)
  const [email, setEmail] = useState(me.email)
  const [savingProfile, setSavingProfile] = useState(false)

  const [projName, setProjName] = useState(project?.name || '')
  const [projDesc, setProjDesc] = useState(project?.description || '')
  const [savingProject, setSavingProject] = useState(false)

  const [labelName, setLabelName] = useState('')
  const [labelColour, setLabelColour] = useState('#244d3b')
  const [busyLabel, setBusyLabel] = useState(false)

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletingProject, setDeletingProject] = useState(false)

  useEffect(() => {
    setName(me.name)
    setEmail(me.email)
  }, [me.name, me.email])

  useEffect(() => {
    setProjName(project?.name || '')
    setProjDesc(project?.description || '')
  }, [project?.id, project?.name, project?.description])

  const profileDirty = name.trim() !== me.name || email.trim().toLowerCase() !== me.email.toLowerCase()
  const projectDirty =
    !!project &&
    (projName.trim() !== project.name || projDesc.trim() !== (project.description || ''))

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!profileDirty || savingProfile) return
    setSavingProfile(true)
    try {
      await onUpdateProfile({
        name: name.trim(),
        email: email.trim(),
      })
      onToast('Profile updated.')
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Failed to update profile.', true)
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault()
    if (!project || !projectDirty || savingProject) return
    if (!projName.trim()) {
      onToast('Project name cannot be empty.', true)
      return
    }
    setSavingProject(true)
    try {
      const { project: updated } = await projectsApi.update(project.id, {
        name: projName.trim(),
        description: projDesc.trim(),
      })
      onProjectUpdated(updated)
      onToast('Project details updated.')
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Failed to update project.', true)
    } finally {
      setSavingProject(false)
    }
  }

  async function handleAddLabel(e: React.FormEvent) {
    e.preventDefault()
    if (!project || !labelName.trim() || busyLabel) return
    setBusyLabel(true)
    try {
      const { label } = await projectsApi.createLabel(project.id, {
        name: labelName.trim(),
        colour: labelColour,
      })
      onProjectUpdated({
        ...project,
        labels: [...project.labels, label].sort((a, b) => a.name.localeCompare(b.name)),
      })
      setLabelName('')
      onToast(`Label "${label.name}" created.`)
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Failed to create label.', true)
    } finally {
      setBusyLabel(false)
    }
  }

  async function handleDeleteLabel(labelId: string, labelTitle: string) {
    if (!project || busyLabel) return
    setBusyLabel(true)
    try {
      await projectsApi.deleteLabel(project.id, labelId)
      onProjectUpdated({
        ...project,
        labels: project.labels.filter((l) => l.id !== labelId),
      })
      onToast(`Label "${labelTitle}" removed.`)
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Failed to remove label.', true)
    } finally {
      setBusyLabel(false)
    }
  }

  async function handleDeleteProject() {
    if (!project || deletingProject) return
    setDeletingProject(true)
    try {
      await projectsApi.delete(project.id)
      setConfirmDelete(false)
      onProjectDeleted(project.id)
      onToast(`Project "${project.name}" deleted.`)
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Failed to delete project.', true)
    } finally {
      setDeletingProject(false)
    }
  }

  return (
    <div className="grid gap-5">
      <PageTitle
        title="Settings"
        description="Manage your account, project details, and labels."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${panel} grid content-start gap-4 p-5`}>
          <div className="flex items-center gap-3">
            <Avatar person={me} size={44} />
            <div className="min-w-0 flex-1">
              <h2 className={heading}>Profile</h2>
              <p className="truncate text-muted">{me.email}</p>
            </div>
          </div>

          <form className="grid gap-3" onSubmit={handleSaveProfile}>
            <Field label="Display name">
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                className={input}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Email address">
              <input
                type="email"
                required
                className={input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                className={`${ghost} text-[#943b36] hover:bg-[#fbe9e6] hover:text-[#79312c]`}
                onClick={() => void onLogout()}
              >
                Sign Out
              </button>
              <button className={primary} disabled={!profileDirty || savingProfile}>
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        </section>

        {project && (
          <section className={`${panel} grid content-start gap-4 p-5`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className={heading}>Project Details</h2>
                <p className="text-muted">
                  {project.name} ({project.identifier})
                </p>
              </div>
              <span className="rounded-md bg-sage px-2 py-1 text-xs font-extrabold text-brand">
                {isOwner ? 'Owner' : 'Member'}
              </span>
            </div>

            {isOwner ? (
              <form className="grid gap-3" onSubmit={handleSaveProject}>
                <Field label="Project name">
                  <input
                    type="text"
                    required
                    maxLength={70}
                    className={input}
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    rows={2}
                    maxLength={220}
                    className={input}
                    value={projDesc}
                    onChange={(e) => setProjDesc(e.target.value)}
                  />
                </Field>
                <div className="flex justify-end pt-2">
                  <button className={primary} disabled={!projectDirty || savingProject}>
                    {savingProject ? 'Saving…' : 'Save Project'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-2 text-muted">
                <p>
                  <strong className="text-ink">Description:</strong>{' '}
                  {project.description || 'No description'}
                </p>
                <p>Only project owners can edit project settings.</p>
              </div>
            )}
          </section>
        )}
      </div>

      {project && (
        <section className={`${panel} grid gap-4 p-5`}>
          <div>
            <h2 className={heading}>Project Labels</h2>
            <p className="text-muted">
              Labels available on issues in <strong>{project.name}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {project.labels.length ? (
              project.labels.map((l) => (
                <span
                  key={l.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 font-bold"
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: l.colour }}
                  />
                  <span>{l.name}</span>
                  {isOwner && (
                    <button
                      type="button"
                      disabled={busyLabel}
                      aria-label={`Remove ${l.name} label`}
                      className="ml-1 rounded-md p-0.5 text-muted hover:bg-[#fbe9e6] hover:text-[#943b36]"
                      onClick={() => void handleDeleteLabel(l.id, l.name)}
                    >
                      <Icon name="x" size={14} />
                    </button>
                  )}
                </span>
              ))
            ) : (
              <p className="text-muted">No labels in this project yet.</p>
            )}
          </div>

          {isOwner && (
            <form
              className="flex flex-wrap items-end gap-3 border-t border-line pt-4"
              onSubmit={handleAddLabel}
            >
              <div className="min-w-48 flex-1">
                <Field label="New label name">
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g. Security"
                    className={input}
                    value={labelName}
                    onChange={(e) => setLabelName(e.target.value)}
                  />
                </Field>
              </div>
              <div>
                <span className="mb-1.5 block font-bold text-ink">Colour</span>
                <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-2.5">
                  {PRESET_COLOURS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Select colour ${c}`}
                      aria-pressed={labelColour === c}
                      className={`size-6 rounded-full transition-transform ${labelColour === c ? 'scale-110 ring-2 ring-ink ring-offset-2' : ''}`}
                      style={{ background: c }}
                      onClick={() => setLabelColour(c)}
                    />
                  ))}
                </div>
              </div>
              <button className={secondary} disabled={!labelName.trim() || busyLabel}>
                <Icon name="plus" size={16} />
                Add Label
              </button>
            </form>
          )}
        </section>
      )}

      {project && isOwner && (
        <section className={`${panel} flex flex-wrap items-center justify-between gap-4 border-[#f1cbc7] p-5`}>
          <div>
            <h2 className={`${heading} text-[#803b39]`}>Danger Zone</h2>
            <p className="text-muted">
              Permanently delete <strong>{project.name}</strong> and all its issues, comments, and
              history.
            </p>
          </div>
          <button
            type="button"
            className={`${primary} bg-[#943b36]! hover:bg-[#79312c]!`}
            onClick={() => setConfirmDelete(true)}
          >
            Delete Project
          </button>
        </section>
      )}

      {confirmDelete && project && (
        <Modal title={`Delete ${project.name}?`} onClose={() => setConfirmDelete(false)}>
          <p className="mb-5 text-muted">
            This will permanently delete <strong>{project.name}</strong> ({project.identifier}) and
            all of its issues, comments, and audit history. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={secondary}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingProject}
              className={`${primary} bg-[#943b36]! hover:bg-[#79312c]!`}
              onClick={() => void handleDeleteProject()}
            >
              {deletingProject ? 'Deleting…' : 'Delete Project'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

