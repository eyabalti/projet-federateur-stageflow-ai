import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function WorkspaceNotificationBell({ role }) {
  const path = role === 'company' ? '/entreprise/notifications' : '/etudiant/notifications'

  return (
    <Link className="dashboard-notification-link" to={path} aria-label="Ouvrir les notifications">
      <Bell size={20} />
      <span className="notification-indicator" aria-hidden="true" />
    </Link>
  )
}
