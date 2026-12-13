import * as React from 'react'

export const fieldClass =
  'w-full rounded-default border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-0'

const MAX_IMAGE_MB = 2
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024

const badgeStyles: Record<string, string> = {
  Paid: 'bg-light-secondary-container text-light-on-secondary-container',
  Delivered: 'bg-light-secondary-container text-light-on-secondary-container',
  Active: 'bg-light-secondary-container text-light-on-secondary-container',
  'In Stock': 'bg-light-secondary-container text-light-on-secondary-container',
  Pending: 'bg-light-surface-container-high text-light-on-surface',
  Processing: 'bg-light-surface-container-high text-light-on-surface',
  Shipped: 'bg-light-surface-container-high text-light-on-surface',
  'Low Stock': 'bg-rating-star/15 text-rating-star',
  Refunded: 'bg-light-error/10 text-light-error',
  Cancelled: 'bg-light-error/10 text-light-error',
  Inactive: 'bg-light-error/10 text-light-error',
  'Out of Stock': 'bg-light-error/10 text-light-error',
}

export const StatusBadge: React.FC<{ value: string }> = ({ value }) => (
  <span
    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-label text-label-sm ${
      badgeStyles[value] ?? 'bg-light-surface-container-high text-light-on-surface'
    }`}
  >
    {value}
  </span>
)

export const AdminPageHeader: React.FC<{
  title: string
  description: string
  actions?: React.ReactNode
}> = ({ title, description, actions }) => (
  <header className="bg-light-surface border-b border-light-outline-variant/40 px-page-margin py-4">
    <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  </header>
)

export const AdminModal: React.FC<{
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
}> = ({ open, title, description, onClose, children, footer, size = 'md' }) => {
  React.useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  const width = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl'

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-dark-bar/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`my-auto w-full ${width} rounded-xl bg-light-surface shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant/40 px-6 py-4">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
            {description && <p className="font-body text-body-sm text-light-on-surface-variant">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-light-outline-variant/40 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export const ConfirmDialog: React.FC<{
  open: boolean
  title: string
  message: React.ReactNode
  confirmLabel?: string
  onCancel: () => void
  onConfirm: () => void
}> = ({ open, title, message, confirmLabel = 'Delete', onCancel, onConfirm }) => (
  <AdminModal
    open={open}
    title={title}
    onClose={onCancel}
    size="sm"
    footer={
      <>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex items-center gap-1.5 rounded-full bg-light-error px-4 py-2 font-label text-label-md text-light-on-error hover:opacity-90"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
          {confirmLabel}
        </button>
      </>
    }
  >
    <p className="font-body text-body-md text-light-on-surface-variant">{message}</p>
  </AdminModal>
)

export const Field: React.FC<{
  label: string
  children: React.ReactNode
  error?: string
  hint?: string
  className?: string
}> = ({ label, children, error, hint, className }) => (
  <label className={`flex flex-col gap-1.5 font-label text-label-md text-light-on-surface ${className ?? ''}`}>
    <span>{label}</span>
    {children}
    {hint && !error && <span className="font-body text-body-sm text-light-on-surface-variant">{hint}</span>}
    {error && <span className="font-body text-body-sm text-light-error">{error}</span>}
  </label>
)

export const EmptyState: React.FC<{
  icon: string
  title: string
  message?: string
  action?: React.ReactNode
}> = ({ icon, title, message, action }) => (
  <div className="flex flex-col items-center gap-3 rounded-lg bg-light-surface-container px-6 py-12 text-center">
    <span className="material-symbols-outlined text-[36px] text-light-on-surface-variant" aria-hidden="true">{icon}</span>
    <p className="font-title text-title-md text-light-on-surface">{title}</p>
    {message && <p className="font-body text-body-sm text-light-on-surface-variant">{message}</p>}
    {action}
  </div>
)

export const ImagePicker: React.FC<{
  value: string
  onChange: (value: string) => void
  images: string[]
}> = ({ value, onChange, images }) => {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [error, setError] = React.useState<string | null>(null)

  const openPicker = () => inputRef.current?.click()

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('That file is not an image. Choose a JPG, PNG, WEBP or GIF file.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`Image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum size is ${MAX_IMAGE_MB} MB.`)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result)
        setError(null)
      } else {
        setError('Could not read that image. Please try another file.')
      }
    }
    reader.onerror = () => setError('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-2">
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" aria-label="Upload product photo" />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={openPicker}
          aria-label="Choose an image from your computer"
          className="group relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-light-outline-variant bg-light-surface-container hover:border-light-primary"
        >
          {value ? (
            <img src={value} alt="" className="h-full w-full object-contain p-1" />
          ) : (
            <span className="material-symbols-outlined text-[24px] text-light-on-surface-variant" aria-hidden="true">add_photo_alternate</span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-dark-bar/45 text-light-inverse-on-surface opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">
            <span className="material-symbols-outlined text-[20px]">upload</span>
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <input
            value={value.startsWith('data:') ? '' : value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={value.startsWith('data:') ? 'Image selected from your computer' : 'Paste image URL or upload a file'}
            className={fieldClass}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">upload</span>
              Upload from computer
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setError(null)
                }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-error"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      {error ? (
        <span role="alert" className="font-body text-body-sm text-light-error">{error}</span>
      ) : (
        <span className="font-body text-body-sm text-light-on-surface-variant">JPG, PNG, WEBP or GIF up to {MAX_IMAGE_MB} MB. Click the preview to browse files.</span>
      )}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {images.map((src) => (
          <button
            key={src}
            type="button"
            onClick={() => {
              onChange(src)
              setError(null)
            }}
            aria-label="Choose image"
            aria-pressed={value === src}
            className={[
              'h-14 w-14 shrink-0 overflow-hidden rounded-md border bg-light-surface-container transition-colors',
              value === src ? 'border-light-primary ring-2 ring-light-primary/30' : 'border-light-outline-variant hover:border-light-primary',
            ].join(' ')}
          >
            <img src={src} alt="" className="h-full w-full object-contain p-1" />
          </button>
        ))}
      </div>
    </div>
  )
}

export const ActionIconButton: React.FC<{
  label: string
  icon: string
  onClick: () => void
  tone?: 'default' | 'danger'
}> = ({ label, icon, onClick, tone = 'default' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={[
      'inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors',
      tone === 'danger'
        ? 'text-light-error hover:bg-light-error/10'
        : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-primary',
    ].join(' ')}
  >
    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{icon}</span>
  </button>
)
