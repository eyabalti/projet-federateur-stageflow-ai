import { useEffect, useState } from 'react'
import { Bell, BriefcaseBusiness, CheckCircle2, FileText, LayoutDashboard, User, XCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listCompanyOffers, listOfferApplications, listStudentApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const applicationStatus = {
  SUBMITTED: 'Candidature envoyée',
  UNDER_REVIEW: 'Candidature en cours d’étude',
  SHORTLISTED: 'Candidature présélectionnée',
  ACCEPTED: 'Candidature acceptée',
  REJECTED: 'Candidature refusée',
}

function formatDate(value) {
  if (!value) return 'Date non renseignée'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date non renseignée'
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function NotificationsPage({ role = 'student' }) {
  const isCompany = role === 'company'
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const displayName = isCompany ? profile?.companyName || 'Entreprise' : profile?.fullName || 'Étudiant'
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const rootPath = isCompany ? PATHS.COMPANY_DASHBOARD : PATHS.STUDENT_DASHBOARD

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant manquant. Reconnectez-vous pour charger les notifications.')
      setLoading(false)
      return undefined
    }
    let active = true
    const load = isCompany
      ? listCompanyOffers(profile.userId).then(async (offers) => {
        const groups = await Promise.all(offers.map((offer) => listOfferApplications(offer.id)))
        return groups.flatMap((applications, index) => applications.map((application) => ({
          ...application,
          offerTitle: application.offerTitle || offers[index].title,
          offerId: application.offerId || offers[index].id,
        })))
      })
      : listStudentApplications(profile.userId)

    load.then((applications) => {
      if (!active) return
      const entries = applications.map((application) => ({
        ...application,
        date: application.updatedAt || application.createdAt,
      })).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      setNotifications(entries)
    }).catch((requestError) => {
      if (active) setError(requestError.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [isCompany, profile?.userId])

  const disconnect = () => {
    logout()
    navigate(isCompany ? PATHS.COMPANY_LOGIN : PATHS.STUDENT_LOGIN, { replace: true })
  }

  const companyNav = (
    <>
      <Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
      <Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link>
      <Link to="/entreprise/candidatures"><FileText size={19} /> Candidatures</Link>
      <Link to="/entreprise/profil"><User size={19} /> Profil entreprise</Link>
    </>
  )

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={rootPath}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{displayName}</strong><small>{isCompany ? 'Espace entreprise' : 'Espace étudiant'}</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          {isCompany ? companyNav : (
            <>
              <Link to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
              <Link to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link>
              <Link to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link>
              <Link to="/etudiant/profil"><User size={19} /> Mon profil</Link>
            </>
          )}
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span><Link to={rootPath}>{isCompany ? 'Espace entreprise' : 'Espace étudiant'}</Link> &nbsp;›&nbsp; <strong>Notifications</strong></span><div className="dashboard-topbar-actions"><WorkspaceNotificationBell role={role} /><span className="dashboard-avatar">{initials}</span></div></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span>STAGEFLOW AI · {isCompany ? 'ESPACE ENTREPRISE' : 'ESPACE ÉTUDIANT'}</span><h1>Notifications</h1><p>{isCompany ? 'Suivez les nouvelles candidatures et les pièces à vérifier.' : 'Retrouvez les réponses des entreprises concernant vos candidatures.'}</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <section className="notification-page-card">
            {loading ? <div className="admin-empty">Chargement des notifications…</div> : notifications.length ? (
              <ul className="notification-page-list">
                {notifications.map((item) => {
                  const missingCv = item.cvReviewStatus === 'MISSING'
                  const inappropriateCv = item.cvReviewStatus === 'INAPPROPRIATE'
                  const title = isCompany
                    ? missingCv ? 'CV manquant' : inappropriateCv ? 'Contenu inapproprié signalé' : item.cvReviewStatus === 'PENDING_REVIEW' ? 'Nouveau CV à examiner' : 'Nouvelle candidature reçue'
                    : inappropriateCv ? 'Votre CV nécessite une correction' : applicationStatus[item.status] || 'Mise à jour de candidature'
                  const detail = isCompany
                    ? inappropriateCv ? item.cvReviewMessage || 'Le CV a été marqué comme inapproprié lors de la vérification manuelle.' : missingCv ? 'Le candidat a envoyé sa candidature sans joindre de CV.' : `Candidature de ${item.studentName || 'un étudiant'} pour « ${item.offerTitle} ».`
                    : inappropriateCv ? item.cvReviewMessage || 'L’entreprise a marqué le contenu du CV comme inapproprié. Vérifiez le document et contactez l’entreprise si nécessaire.' : item.cvReviewStatus === 'MISSING' ? 'Aucun CV n’était joint à cette candidature.' : item.decisionMessage || `Votre candidature pour « ${item.offerTitle} » a été mise à jour.`
                  const Icon = inappropriateCv ? XCircle : item.status === 'ACCEPTED' || item.status === 'SHORTLISTED' ? CheckCircle2 : Bell
                  const href = isCompany ? `/entreprise/candidats/${item.id}` : '/etudiant/candidatures'
                  return (
                    <li className={inappropriateCv ? 'notification-page-item is-warning' : ''} key={item.id}>
                      <span className="notification-page-icon"><Icon size={20} /></span>
                      <div className="notification-page-copy">
                        <strong>{title}</strong>
                        <p>{detail}</p>
                        <small>{isCompany ? item.studentName || 'Candidat' : item.offerTitle} · {formatDate(item.date)}</small>
                      </div>
                      <Link to={href}>{isCompany ? 'Consulter' : 'Voir mes candidatures'}</Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="notification-page-empty"><Bell size={26} /><h2>Aucune notification pour le moment</h2><p>{isCompany ? 'Les nouvelles candidatures et les CV à vérifier apparaîtront ici.' : 'Les réponses des entreprises apparaîtront ici.'}</p></div>
            )}
          </section>
          <p className="notification-page-note">Ces informations sont générées depuis les candidatures enregistrées en base de données.</p>
        </div>
      </section>
    </main>
  )
}
