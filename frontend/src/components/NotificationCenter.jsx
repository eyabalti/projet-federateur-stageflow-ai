import { useEffect, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { listApplicationsForOffers, listOffers } from '../services/workspace'

const statusLabels = {
  SUBMITTED: 'Candidature envoyée',
  UNDER_REVIEW: 'Candidature en cours d’étude',
  SHORTLISTED: 'Candidat présélectionné',
  ACCEPTED: 'Candidature acceptée',
  REJECTED: 'Candidature refusée',
  PENDING_APPROVAL: 'Nouvelle offre à valider',
}

function formatDate(value) {
  if (!value) return 'Date indisponible'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date indisponible'
    : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    let active = true
    setLoading(true)
    setError('')
    listOffers()
      .then(async (offers) => {
        const [applications, pendingOffers] = await Promise.all([
          listApplicationsForOffers(offers),
          Promise.resolve(offers.filter((offer) => offer.status === 'PENDING_APPROVAL')),
        ])
        if (!active) return
        const titles = new Map(offers.map((offer) => [offer.id, offer.title]))
        const applicationNotifications = applications.map((application) => ({
          ...application,
          id: `application-${application.id}`,
          offerTitle: titles.get(application.offerId) || application.offerTitle || 'Offre supprimée',
        }))
        const offerNotifications = pendingOffers.map((offer) => ({
          id: `offer-${offer.id}`,
          studentName: offer.companyName || 'Entreprise',
          offerTitle: offer.title,
          status: 'PENDING_APPROVAL',
          createdAt: offer.createdAt,
        }))
        const recent = [...applicationNotifications, ...offerNotifications]
          .sort((first, second) => new Date(second.createdAt || 0) - new Date(first.createdAt || 0))
          .slice(0, 10)
        setNotifications(recent)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [isOpen])

  return (
    <>
      <button
        className="notification-trigger"
        type="button"
        aria-label="Afficher les notifications"
        onClick={() => setIsOpen(true)}
      >
        <Bell size={20} />
      </button>
      {isOpen && (
        <div className="notification-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsOpen(false)
        }}>
          <section className="notification-dialog" role="dialog" aria-modal="true" aria-labelledby="notification-title">
            <header>
              <div>
                <h2 id="notification-title">Vos notifications</h2>
                <p>Activité récente des candidatures de la plateforme.</p>
              </div>
              <button type="button" aria-label="Fermer les notifications" onClick={() => setIsOpen(false)}>
                <X size={21} />
              </button>
            </header>
            {error && <p className="auth-login-error" role="alert">{error}</p>}
            {loading ? (
              <p className="notification-empty">Chargement des notifications…</p>
            ) : notifications.length ? (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <Bell size={18} />
                    <div>
                      <strong>{notification.studentName || 'Candidat'}</strong>
                      <span>
                        {statusLabels[notification.status] || notification.status}
                        {' · '}{notification.offerTitle}
                      </span>
                      <time dateTime={notification.createdAt || undefined}>
                        {formatDate(notification.createdAt)}
                      </time>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              !error && <p className="notification-empty">Aucune candidature à signaler pour le moment.</p>
            )}
          </section>
        </div>
      )}
    </>
  )
}
