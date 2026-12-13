import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export const RequireAdmin = ({ children }: { children: ReactNode }) => {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return null

  if (!user || user.role !== 'admin') {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          returnTo: `${location.pathname}${location.search}`,
          message: 'Please sign in with an admin account to open the dashboard.',
        }}
      />
    )
  }

  return <>{children}</>
}

export const RequireUser = ({ children }: { children: ReactNode }) => {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return null

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          returnTo: `${location.pathname}${location.search}`,
          message: 'Please sign in to view your account.',
        }}
      />
    )
  }

  return <>{children}</>
}
