import * as React from 'react'

export interface RevealProps {
  children: React.ReactNode
  className?: string
  /** Stagger step. Each step adds ~55ms (capped so long grids stay snappy). */
  delay?: number
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const Reveal: React.FC<RevealProps> = ({ children, className = '', delay = 0 }) => {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -32px 0px',
      },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const stagger = Math.min(Math.max(delay, 0) * 55, 260)

  const style: React.CSSProperties = prefersReducedMotion()
    ? {}
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 16px, 0)',
        transitionProperty: 'opacity, transform',
        transitionDuration: '600ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        transitionDelay: `${stagger}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
}
