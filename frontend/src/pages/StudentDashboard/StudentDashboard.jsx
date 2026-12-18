import { useEffect, useState } from 'react'
import { BriefcaseBusiness, Check, FileText, LayoutDashboard, User, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listOffers, listStudentApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function StudentDashboard() {
  const { logout, profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const today = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  const fullName = profile?.fullName || 'Étudiant'
  const firstName = fullName.split(' ')[0]
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.STUDENT_LOGIN, { replace: true })
  }

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant étudiant manquant. Reconnectez-vous pour charger votre tableau de bord.')
      return
    }
    let active = true
    Promise.all([listOffers(), listStudentApplications(profile.userId)])
      .then(([offers, applications]) => {
        if (!active) return
        const completedFields = [profile.fullName, profile.email, profile.phone, profile.university, profile.studyLevel, profile.skills, profile.address]
          .filter((value) => typeof value === 'string' && value.trim()).length
        const publishedOffers = offers.filter((offer) => offer.status === 'PUBLISHED')
        setStats({
          offers: publishedOffers.length,
          applications: applications.length,
          pending: applications.filter((application) => ['SUBMITTED', 'UNDER_REVIEW'].includes(application.status)).length,
          accepted: applications.filter((application) => ['ACCEPTED', 'SHORTLISTED'].includes(application.status)).length,
          rejected: applications.filter((application) => application.status === 'REJECTED').length,
          profileCompletion: Math.round((completedFields / 7) * 100),
          latestApplications: applications.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 4),
          recommendations: publishedOffers.slice(0, 2),
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => { active = false }
  }, [profile?.userId, profile?.fullName, profile?.email, profile?.phone, profile?.university, profile?.studyLevel, profile?.skills, profile?.address])

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.STUDENT_DASHBOARD}>
          <span className="dashboard-logo">✦</span>
          <strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile">
          <span>{initials}</span>
          <div><strong>{fullName}</strong><small>Espace étudiant</small></div>
        </div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link className="active" to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link>
          <Link to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link>
          <Link to="/etudiant/profil"><User size={19} /> Mon profil</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Espace étudiant &nbsp;›&nbsp; <strong>Tableau de bord</strong></span>
          <div><span className="dashboard-role">ESPACE ÉTUDIANT</span><WorkspaceNotificationBell role="student" /><span className="dashboard-avatar">{initials}</span></div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>VOTRE AVENIR PREND FORME ICI</span><h1>Bonjour {firstName}, bienvenue !</h1><p>Les bonnes opportunités. Les bons talents. Au bon endroit.</p></div>
            <div className="dashboard-date">▣ {today}</div>
          </div>
          <article className="dashboard-banner">
            <span>✦ VOTRE PROCHAINE AVENTURE COMMENCE ICI</span>
            <h2>Un stage qui vous ressemble. Un avenir qui vous inspire.</h2>
            <p>Connectez les ambitions d’aujourd’hui aux réussites de demain.</p>
            <Link to="/etudiant/offres">Explorer les opportunités <ArrowRight size={18} /></Link>
          </article>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="student-opportunity-summary">
            <span className="student-summary-icon">✦</span>
            <div><strong>Un espace d’opportunités, rien que pour vous.</strong><p>{stats ? `${stats.recommendations.length} offre(s) publiée(s) à découvrir.` : 'Les offres publiées apparaîtront ici.'}</p></div>
            <Link to="/etudiant/profil">Ajuster mon profil <ArrowRight size={17} /></Link>
          </div>
          <div className="dashboard-metrics student-dashboard-metrics">
            <article><span className="metric-icon"><FileText size={19} /></span><p>Mes candidatures</p><strong>{stats ? stats.applications : '—'}</strong><small>Votre parcours en un coup d’œil</small></article>
            <article><span className="metric-icon metric-icon-purple"><BriefcaseBusiness size={19} /></span><p>En attente</p><strong>{stats ? stats.pending : '—'}</strong><small>Des opportunités en cours</small></article>
            <article><span className="metric-icon metric-icon-cyan"><Check size={19} /></span><p>Acceptées / présélectionnées</p><strong>{stats ? stats.accepted : '—'}</strong><small>La prochaine étape vous attend</small></article>
            <article><span className="metric-icon metric-icon-green"><BriefcaseBusiness size={19} /></span><p>Refusées</p><strong>{stats ? stats.rejected : '—'}</strong><small>Gardez le cap, continuez à postuler</small></article>
          </div>
          <section className="student-dashboard-panel">
            <div className="company-panel-heading"><div><h2>Dernières candidatures</h2><p>Les réponses envoyées par les entreprises.</p></div><Link to="/etudiant/candidatures">Tout voir <ArrowRight size={17} /></Link></div>
            {stats?.latestApplications.length ? <div className="student-dashboard-applications">
              {stats.latestApplications.map((application) => (
                <article key={application.id}>
                  <span><strong>{application.offerTitle}</strong><small>{application.createdAt ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(application.createdAt)) : 'Date non renseignée'}</small></span>
                  <span className={`company-status ${application.status?.toLowerCase()}`}>{({ SUBMITTED: 'Envoyée', UNDER_REVIEW: 'En cours d’étude', SHORTLISTED: 'Présélectionnée', ACCEPTED: 'Acceptée', REJECTED: 'Refusée' })[application.status] || application.status}</span>
                  {application.decisionMessage && <p>{application.decisionMessage}</p>}
                </article>
              ))}
            </div> : <div className="company-dashboard-empty">Vous n’avez pas encore envoyé de candidature. <Link to="/etudiant/offres">Explorer les offres</Link></div>}
          </section>
          <section className="student-dashboard-panel">
            <div className="company-panel-heading"><div><h2>Sélectionnées pour votre parcours</h2><p>Des stages publiés par les entreprises de la plateforme.</p></div><Link to="/etudiant/offres">Toutes les offres <ArrowRight size={17} /></Link></div>
            <div className="offer-grid">
              {stats?.recommendations.map((offer) => <article className="offer-card" key={offer.id}>
                <div className="offer-card-head"><span className="offer-company-logo">{(offer.companyName || 'E').slice(0, 1).toUpperCase()}</span><span className="status-active">Active</span></div>
                <p className="offer-company-name">{offer.companyName || 'Entreprise StageFlow'}</p><h2>{offer.title}</h2>
                <p className="offer-meta">{offer.location || 'Ville non précisée'} · {offer.duration || 'Durée à définir'}</p>
                <footer><span>{offer.domain || 'Stage'}</span><Link to={`/etudiant/offres/${offer.id}`}>Voir détails <ArrowRight size={17} /></Link></footer>
              </article>)}
              {stats && !stats.recommendations.length && <div className="company-dashboard-empty">Aucune offre publiée pour le moment.</div>}
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}
