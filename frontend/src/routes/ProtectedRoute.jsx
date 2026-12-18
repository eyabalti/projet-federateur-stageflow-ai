import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { PATHS } from './paths'

export default function ProtectedRoute({ children }) {
  const { token } = useAuth()
  return token ? children : <Navigate to={PATHS.ADMIN_LOGIN} replace />
}
