import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

type ScrollContext = 'window' | 'documentElement'

const smoothScrollToTop = (
  duration = 600,
  context: ScrollContext = 'window',
  cancelable = true,
) => {
  const startTime = performance.now()

  const scrollStep = () => {
    const currentTime = performance.now()
    const elapsedTime = currentTime - startTime
    const progress = Math.min(elapsedTime / duration, 1)
    const finalY = 0

    if (context === 'documentElement') {
      ;(document.documentElement as HTMLElement).scrollTo(0, finalY)
    } else {
      ;(window as Window).scrollTo(0, finalY)
    }

    if (progress < 1 && cancelable) {
      ;(window as Window).requestAnimationFrame(scrollStep)
    }
  }

  ;(window as Window).requestAnimationFrame(scrollStep)
}

export const ScrollToTop = () => {
  const { pathname, search } = useLocation()

  useEffect(() => {
    smoothScrollToTop(600, 'window', true)
  }, [pathname, search])

  return null
}

export const useSafeScrollToTop = (
  duration = 600,
  context: ScrollContext = 'window',
) => {
  const [isScrolling, setIsScrolling] = useState(false)
  const rafRef = useRef<number | null>(null)

  const handleScroll = () => {
    setIsScrolling(true)
    if (rafRef.current) {
      ;(window as Window).cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  useEffect(() => {
    ;(window as Window).addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      ;(window as Window).removeEventListener('scroll', handleScroll)
      if (rafRef.current) {
        ;(window as Window).cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const scrollToTop = () => {
    setIsScrolling(false)
    smoothScrollToTop(duration, context, true)
  }

  return { scrollToTop, isScrolling }
}