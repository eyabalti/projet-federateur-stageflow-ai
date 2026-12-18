import { useEffect, useState } from 'react'
import { BriefcaseBusiness, FileText, LayoutDashboard, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { getApplicationCvUrl, listStudentApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const statusLabels = {
  SUBMITTED: 'Envoyée',
  UNDER_REVIEW: 'En cours d’étude',
  SHORTLISTED: 'Présélectionnée',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

export default function StudentApplications() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [applications, setApplications] = useState([])
  const [error, setError] = useState('')
  const fullName = profile?.fullName || 'Étudiant'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.STUDENT_LOGIN, { replace: true })
  }
  useEffect(() => {
    if (profile?.userId) listStudentApplications(profile.userId).then(setApplications).catch((requestError) => setError(requestError.message))
  }, [profile?.userId])
  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.STUDENT_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{fullName}</strong><small>Espace étudiant</small></div></div>
        <nav><span className="dashboard-nav-label">ESPACE DE TRAVAIL</span><Link to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link><Link to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link><Link className="active" to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link><Link to="/etudiant/profil"><User size={19} /> Mon profil</Link></nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace étudiant &nbsp;›&nbsp; <strong>Mes candidatures</strong></span><WorkspaceNotificationBell role="student" /></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span>VOTRE AVENIR PREND FORME ICI</span><h1>Mes candidatures</h1><p>Suivez toutes vos demandes de stage.</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="admin-users-card">
            <div className="admin-users-head"><strong>Offre</strong><strong>Statut et réponse</strong><strong>CV / lettre</strong></div>
            {applications.map((application) => (
              <div className="admin-user-row" key={application.id}>
                <strong>{application.offerTitle}</strong>
                <span>
                  <span className={application.status === 'ACCEPTED' || application.status === 'SHORTLISTED' ? 'status-active' : 'status-pending'}>
                    {statusLabels[application.status] || application.status}
                  </span>
                  {application.decisionMessage && <small className={`application-decision-message${application.status === 'REJECTED' ? ' rejection' : ''}`}>
                    {application.status === 'REJECTED' && <strong>Motif de refus transmis : </strong>}
                    {application.decisionMessage}
                  </small>}
                  {application.cvReviewStatus === 'INAPPROPRIATE' && <small className="application-decision-message rejection"><strong>CV à corriger : </strong>{application.cvReviewMessage || 'Le contenu du CV a été marqué comme inapproprié.'}</small>}
                  {application.cvReviewStatus === 'MISSING' && <small className="application-decision-message">Aucun CV n’était joint à cette candidature.</small>}
                </span>
                <span>
                  {application.cvDownloadPath && <a href={getApplicationCvUrl(application.id)} target="_blank" rel="noreferrer">Voir {application.cvFileName || 'mon CV PDF'}</a>}
                  {application.coverLetter && <small>{application.coverLetter}</small>}
                </span>
              </div>
            ))}
            {applications.length === 0 && <div className="admin-empty">Vous n’avez pas encore envoyé de candidature.</div>}
          </div>
        </div>
      </section>
    </main>
  )
}
