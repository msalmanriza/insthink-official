import * as React from 'react'
import { TrustBadge } from '../../types'
import { Reveal } from '../common/Reveal'

export interface TrustStripProps {
  badges: TrustBadge[]
}

export const TrustStrip: React.FC<TrustStripProps> = ({
  badges,
}) => {
  return (
    <section
      id="trust"
      aria-label="Store guarantees"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg py-gutter-lg border-y border-light-outline-variant/40"
    >
      {(badges || []).map((badge, index) => (
        <Reveal key={badge.id} delay={index}>
          <div className="flex items-center gap-3.5">
            <span
              className="w-10 h-10 rounded-default bg-light-surface-container flex items-center justify-center text-light-on-surface shrink-0 transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-light-surface-container-high motion-reduce:hover:scale-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{badge.icon}</span>
            </span>
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">{badge.title}</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">{badge.description}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </section>
  )
}