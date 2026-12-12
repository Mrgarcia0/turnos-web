import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

/** Guards the business area: no session, no access. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
