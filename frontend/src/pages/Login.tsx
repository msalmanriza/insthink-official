import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ScrollToTop } from '../components/common/ScrollToTop'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/api'
import type { UserRole } from '../types'

type Mode = 'login' | 'register'

interface LoginState {
  from?: string
  returnTo?: string
  message?: string
}

const fieldClass =
  'w-full rounded-default border border-light-outline-variant bg-light-surface px-4 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-0'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RETURN_TO_PATTERN = /^\/(?!\/)[^\s]*$/

const safeReturnTo = (value: string | null | undefined): string | null => {
  if (!value) return null
  // Only allow internal, single-slash paths so the query string cannot be used
  // for an open redirect to another origin.
  return RETURN_TO_PATTERN.test(value) ? value : null
}

export default function Login() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? null) as LoginState | null

  const [mode, setMode] = React.useState<Mode>('login')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [phone, setPhone] = React.useState<string | undefined>(undefined)
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const params = new URLSearchParams(location.search)
  const returnTo = safeReturnTo(state?.returnTo ?? state?.from ?? params.get('returnTo'))

  const targetFor = (role: UserRole): string => {
    if (returnTo) {
      if (returnTo.startsWith('/admin') && role !== 'admin') return '/account'
      return returnTo
    }
    return role === 'admin' ? '/admin' : '/account'
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    const trimmedName = name.trim()

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail) || trimmedEmail.length > 254) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6 || password.length > 128) {
      setError('Password must be between 6 and 128 characters long.')
      return
    }
    if (mode === 'register' && phone && (!/^[+\d\s-]{1,16}$/.test(phone) || phone.length > 16)) {
      setError('Please enter a valid phone number (maximum 16 characters).')
      return
    }

    setSubmitting(true)
    try {
      const nextUser =
        mode === 'login'
          ? await login(trimmedEmail, password)
          : await register(trimmedName, trimmedEmail, password, phone || undefined)
      navigate(targetFor(nextUser.role), { replace: true })
    } catch (submitError) {
      // Show only safe, user-facing messages; never surface stack traces.
      const fallback =
        mode === 'login'
          ? 'Unable to sign in. Please check your email and password.'
          : 'Unable to create your account right now. Please try again later.'
      setError(submitError instanceof ApiError ? submitError.message : fallback)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-xl flex justify-center">
      <div className="w-full max-w-lg flex flex-col gap-gutter-lg">
        <ScrollToTop />
        <section className="rounded-xl bg-hero-tint p-8 flex flex-col gap-2">
          <span className="font-label text-label-md text-light-primary-container">Insthink Account</span>
          <h1 className="font-display text-display-md-mobile text-light-on-surface">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            {mode === 'login'
              ? 'Sign in to manage your orders, wishlist, and delivery details.'
              : 'Join Insthink to save favourites and check out faster.'}
          </p>
        </section>

        {error && (
          <div role="alert" className="rounded-default border border-light-error/30 bg-light-error/10 px-4 py-3 font-body text-body-md text-light-error">
            {error}
          </div>
        )}

        {user && (
          <div className="rounded-default border border-light-outline-variant bg-light-surface-container px-4 py-3 font-body text-body-md text-light-on-surface-variant">
            Signed in as <span className="font-label text-light-on-surface">{user.name}</span> ({user.role}).
          </div>
        )}

        <section className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5">
          <div role="tablist" aria-label="Authentication options" className="flex rounded-full bg-light-surface-container p-1">
            {(['login', 'register'] as Mode[]).map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={mode === option}
                onClick={() => setMode(option)}
                className={[
                  'flex-1 px-4 py-2 rounded-full font-label text-label-lg capitalize transition-colors duration-150',
                  mode === option ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant hover:text-light-on-surface',
                ].join(' ')}
              >
                {option}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-light-on-surface">
                  Full name
                  <input
                    required
                    name="name"
                    autoComplete="name"
                    maxLength={120}
                    minLength={2}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={fieldClass}
                    placeholder="Jordan Lee"
                  />
                </label>
                <label className="font-label text-label-md text-light-on-surface">
                  Phone number
                  <input
                    name="phone"
                    maxLength={16}
                    value={phone ?? ''}
                    onChange={(event) => setPhone(event.target.value)}
                    type="tel"
                    placeholder="+628123456789"
                    className={fieldClass}
                  />
                </label>
              </div>
            )}
            <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
              Email
              <input
                required
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClass}
                placeholder="you@example.com"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
              Password
              <div className="relative">
                <input
                  required
                  minLength={6}
                  maxLength={128}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={`${fieldClass} pr-12`}
                  placeholder="••••••••"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md text-[#0B120E]/75 transition-colors duration-150 hover:bg-light-primary-container hover:text-[#004F26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126937]"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff size={20} strokeWidth={2} className="pointer-events-none" aria-hidden="true" />
                  ) : (
                    <Eye size={20} strokeWidth={2} className="pointer-events-none" aria-hidden="true" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="font-label text-label-lg">
                {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              </span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </button>
          </form>
        </section>

      </div>
    </main>
  )
}
