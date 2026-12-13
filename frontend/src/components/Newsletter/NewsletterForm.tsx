import * as React from 'react'
import { ApiError, newsletterApi } from '../../services/api'
import { Reveal } from '../common/Reveal'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_EMAIL_LENGTH = 254

type StatusTone = 'success' | 'info' | 'error'

interface Status {
  tone: StatusTone
  message: string
}

const statusStyles: Record<StatusTone, string> = {
  success: 'text-dark-primary',
  info: 'text-light-inverse-on-surface/85',
  error: 'text-dark-error',
}

const statusIcons: Record<StatusTone, string> = {
  success: 'check_circle',
  info: 'info',
  error: 'error',
}

export const NewsletterForm: React.FC = () => {
  const [email, setEmail] = React.useState('')
  const [status, setStatus] = React.useState<Status | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const value = email.trim().toLowerCase()
    if (!value || value.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(value)) {
      setStatus({ tone: 'error', message: 'Please enter a valid email address.' })
      return
    }

    setSubmitting(true)
    setStatus(null)

    try {
      const result = await newsletterApi.subscribe(value)
      if (result.alreadySubscribed) {
        setStatus({
          tone: 'info',
          message: 'This email is already subscribed to our newsletter.',
        })
      } else {
        setStatus({
          tone: 'success',
          message: 'Thanks for subscribing! Watch your inbox for new drops and deals.',
        })
      }
      // Clear the field after a successful request (including an existing subscriber).
      setEmail('')
    } catch (error) {
      setStatus({
        tone: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : 'Unable to subscribe right now. Please try again later.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Reveal>
      <section
        aria-label="Newsletter signup"
        className="rounded-xl bg-dark-bar text-light-inverse-on-surface p-6 lg:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
      >
        <div className="flex items-center gap-4">
          <span
            className="w-12 h-12 rounded-md bg-light-primary/30 border border-light-primary-container flex items-center justify-center text-light-inverse-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[24px]">mail</span>
          </span>
          <div>
            <h2 className="font-headline text-headline-md text-light-inverse-on-surface">Join Our Newsletter</h2>
            <p className="font-body text-body-md text-light-outline-variant">
              Get exclusive deals and the latest updates.
            </p>
          </div>
        </div>

        <div className="w-full lg:w-auto flex flex-col gap-2">
          <form
            id="newsletter-form"
            className="w-full lg:w-auto flex items-center rounded-full bg-light-surface p-1.5 gap-2"
            onSubmit={handleSubmit}
            noValidate
          >
            <input
              id="newsletter-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              aria-label="Enter your email address"
              aria-invalid={status?.tone === 'error'}
              aria-describedby="newsletter-status"
              placeholder="Enter your email address"
              className="w-full lg:w-72 bg-transparent border-0 px-4 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (status) setStatus(null)
              }}
              disabled={submitting}
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-light-primary-container text-light-on-primary-container transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-light-primary hover:shadow-lg active:translate-y-0 active:scale-[0.98] shrink-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
            >
              <span className="font-label text-label-lg">{submitting ? 'Subscribing…' : 'Subscribe'}</span>
            </button>
          </form>

          <div
            id="newsletter-status"
            role="status"
            aria-live="polite"
            className={[
              'min-h-4 px-2 font-body text-body-sm',
              status ? statusStyles[status.tone] : 'text-transparent',
            ].join(' ')}
          >
            {status ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {statusIcons[status.tone]}
                </span>
                {status.message}
              </span>
            ) : (
              <span aria-hidden="true">&nbsp;</span>
            )}
          </div>
        </div>
      </section>
    </Reveal>
  )
}
