import * as React from 'react'

export interface AdminColumn {
  key: string
  label: string
  mono?: boolean
  numeric?: boolean
}

export interface AdminTablePageProps {
  title: string
  description: string
  columns?: AdminColumn[]
  rows?: Record<string, string>[]
  actionLabel?: string
}

const badgeMap: Record<string, string> = {
  Paid: 'bg-light-secondary-container text-light-on-secondary-container',
  Completed: 'bg-light-secondary-container text-light-on-secondary-container',
  Active: 'bg-light-secondary-container text-light-on-secondary-container',
  'In Stock': 'bg-light-secondary-container text-light-on-secondary-container',
  Pending: 'bg-light-surface-container-high text-light-on-surface',
  Processing: 'bg-light-surface-container-high text-light-on-surface',
  Draft: 'bg-light-surface-container-high text-light-on-surface',
  'Low Stock': 'bg-rating-star/15 text-rating-star',
  Refunded: 'bg-light-error/10 text-light-error',
  Cancelled: 'bg-light-error/10 text-light-error',
  'Out of Stock': 'bg-light-error/10 text-light-error',
}

export const AdminTablePage: React.FC<AdminTablePageProps> = ({ title, description, columns, rows, actionLabel }) => {
  const safeColumns = Array.isArray(columns) ? columns : []
  const safeRows = Array.isArray(rows) ? rows : []

  return (
    <>
      <header className="bg-light-surface border-b border-light-outline-variant/40 px-page-margin py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">{description}</p>
          </div>
          {actionLabel && (
            <button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span className="font-label text-label-md">{actionLabel}</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg">
        <div className="rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                {safeColumns.map((col) => (
                  <th key={col.key} className={`py-2 pr-4 font-semibold ${col.numeric ? 'text-right' : ''}`}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safeRows.map((row, index) => (
                <tr key={index} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                  {safeColumns.map((col) => {
                    const value = row?.[col.key] ?? ''
                    const badgeClass = badgeMap[value]
                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 pr-4 ${col.mono ? 'font-mono text-mono-sm' : ''} ${col.numeric ? 'text-right tabular-nums' : ''}`}
                      >
                        {badgeClass ? (
                          <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${badgeClass}`}>{value}</span>
                        ) : (
                          value
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  )
}
