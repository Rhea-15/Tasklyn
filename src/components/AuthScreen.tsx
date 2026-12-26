import { useState } from 'react'
import logoUrl from '../assets/logo.png'
import { ApiError } from '../api/client'
import { Field, Icon, glassPanel, heading, input, primary, secondary } from '../tasklyn-ui'

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<void>
  onRegister: (
    name: string,
    email: string,
    password: string,
    role: 'MEMBER' | 'ADMIN',
  ) => Promise<void>
}

export function AuthScreen({ onLogin, onRegister }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await onLogin(email.trim(), password)
      } else {
        await onRegister(name.trim(), email.trim(), password, role)
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Authentication failed. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function fillDemo(demoEmail: string) {
    setMode('login')
    setEmail(demoEmail)
    setPassword('TasklynDemo123!')
    setError('')
    setSubmitting(true)
    try {
      await onLogin(demoEmail, 'TasklynDemo123!')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not sign in with demo account.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_4%_25%,#e0e9d9_0%,transparent_45%),radial-gradient(ellipse_at_85%_56%,#d8ece2_0%,transparent_50%),radial-gradient(ellipse_at_20%_92%,#dae8d8_0%,transparent_45%)] p-4">
      <div className={`${glassPanel} w-full max-w-md p-6 sm:p-8`}>
        <div className="mb-6 flex items-center gap-3">
          <img
            src={logoUrl}
            alt="Tasklyn logo"
            className="size-11 rounded-[14px] object-cover shadow-[0_3px_8px_#244d3b30]"
          />
          <div>
            <div className="text-[24px] leading-none font-extrabold tracking-[-.07em] text-brand">
              Tasklyn<span className="text-brand-hover">.</span>
            </div>
            <p className="mt-1 text-xs font-bold tracking-wide text-muted uppercase">
              Collaborative Issue Tracker
            </p>
          </div>
        </div>

        <div role="tablist" aria-label="Authentication mode" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-mist p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`min-h-10 rounded-lg text-sm font-extrabold transition-colors ${mode === 'login' ? 'bg-white text-brand shadow-xs' : 'text-muted hover:text-brand'}`}
            onClick={() => {
              setMode('login')
              setError('')
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`min-h-10 rounded-lg text-sm font-extrabold transition-colors ${mode === 'register' ? 'bg-white text-brand shadow-xs' : 'text-muted hover:text-brand'}`}
            onClick={() => {
              setMode('register')
              setError('')
            }}
          >
            Create Account
          </button>
        </div>

        <h1 className={heading}>
          {mode === 'login' ? 'Welcome back' : 'Create your workspace account'}
        </h1>
        <p className="mt-1 mb-5 text-muted">
          {mode === 'login'
            ? 'Sign in to access your projects, issues, and team activity.'
            : 'Register to start tracking bugs, tasks, and workflows.'}
        </p>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <Field label="Full name">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Aditi Sharma"
                  className={input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <fieldset>
                <legend className="mb-1.5 font-bold text-ink">Join as</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['MEMBER', 'Member', 'Join projects & track issues'],
                      ['ADMIN', 'Admin', 'Create & manage projects'],
                    ] as const
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={role === val}
                      className={`rounded-xl border p-2.5 text-left transition-colors ${role === val ? 'border-sage-line bg-mint text-brand' : 'border-line bg-white text-muted hover:bg-mist'}`}
                      onClick={() => setRole(val)}
                    >
                      <strong className="block text-sm font-extrabold text-ink">{title}</strong>
                      <span className="block text-xs">{desc}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <Field label="Email address">
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className={input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
              className={input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          {error && (
            <p role="alert" className="rounded-xl bg-[#fae5e2] px-3 py-2 text-sm font-bold text-[#803b39]">
              {error}
            </p>
          )}

          <button type="submit" className={`${primary} w-full`} disabled={submitting}>
            <Icon name={mode === 'login' ? 'arrow' : 'user'} size={17} />
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-4">
          <p className="mb-2.5 text-xs font-extrabold tracking-wider text-muted uppercase">
            Quick Demo Accounts
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className={secondary}
              disabled={submitting}
              onClick={() => void fillDemo('owner@tasklyn.demo')}
            >
              Demo Owner
            </button>
            <button
              type="button"
              className={secondary}
              disabled={submitting}
              onClick={() => void fillDemo('member@tasklyn.demo')}
            >
              Demo Member
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

