import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Check, LayoutDashboard, Settings, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PATHS } from '../../routes/paths'
import { useAuth } from '../../hooks/useAuth'
import { listCompanyOffers, listOfferApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function CompanyDashboard() {
  const { logout, profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const fullName = profile?.fullName || 'Entreprise'
  const firstName = fullName.split(' ')[0]
  const companyName = profile?.companyName || 'Mon entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour charger votre tableau de bord.')
      return
    }
    let active = true
    listCompanyOffers(profile.userId)
      .then(async (offers) => {
        const applicationGroups = await Promise.all(offers.map((offer) => listOfferApplications(offer.id)))
        if (!active) return
        const applications = applicationGroups.flatMap((items, index) =>
        items.map((application) => ({ ...application, offerTitle: application.offerTitle || offers[index].title })),
        )
        setStats({
          offers: offers.length,
          activeOffers: offers.filter((offer) => offer.status === 'PUBLISHED').length,
          applications: applications.length,
          shortlisted: applications.filter((application) => application.status === 'SHORTLISTED').length,
          toReview: applications.filter((application) => ['SUBMITTED', 'UNDER_REVIEW'].includes(application.status)).length,
        offersBreakdown: offers.map((offer, index) => ({
          ...offer,
          applications: applicationGroups[index].length,
          shortlisted: applicationGroups[index].filter((application) => application.status === 'SHORTLISTED').length,
        })),
        candidates: applications,
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => { active = false }
  }, [profile?.userId])

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}>
          <span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile">
          <span>{initials}</span><div><strong>{companyName}</strong><small>Espace entreprise</small></div>
        </div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link className="active" to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link>
          <Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link>
          <Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link>
          <Link to="/entreprise/candidatures"><Users size={19} /> Candidatures {stats?.toReview > 0 && <b className="nav-count">{stats.toReview}</b>}</Link>
          <Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
          <Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
          <Link to="/entreprise/candidats-selectionnes"><Users size={19} /> Candidats présélectionnés</Link>
          <Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Espace entreprise &nbsp;›&nbsp; <strong>Tableau de bord</strong></span>
          <div><span className="dashboard-role company-role">ESPACE ENTREPRISE</span><WorkspaceNotificationBell role="company" /><span className="dashboard-avatar">{initials}</span></div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>STAGEFLOW AI · ESPACE ENTREPRISE</span><h1>Bonjour {firstName}, bienvenue !</h1><p>Tout ce dont vous avez besoin, dans un espace simple et intelligent.</p></div>
            <Link className="dashboard-date publish-button" to="/entreprise/offres/ajouter">＋ Publier une offre</Link>
          </div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="dashboard-metrics company-dashboard-metrics">
            <article><span className="metric-icon"><BriefcaseBusiness size={19} /></span><span className="metric-demo">En direct</span><p>Offres actives</p><strong>{stats ? stats.activeOffers : '—'}</strong><small>Opportunités publiées</small></article>
            <article><span className="metric-icon metric-icon-cyan"><Users size={19} /></span><span className="metric-demo">En direct</span><p>Candidatures reçues</p><strong>{stats ? stats.applications : '—'}</strong><small>Pour toutes vos offres</small></article>
            <article><span className="metric-icon metric-icon-green"><Check size={19} /></span><span className="metric-demo">En direct</span><p>Profils présélectionnés</p><strong>{stats ? stats.shortlisted : '—'}</strong><small>Talents sélectionnés</small></article>
            <article><span className="metric-icon metric-icon-purple"><Sparkles size={19} /></span><span className="metric-demo">En direct</span><p>À examiner</p><strong>{stats ? stats.toReview : '—'}</strong><small>Candidatures en attente</small></article>
          </div>
          <section className="company-dashboard-panel company-chart-panel">
            <div className="company-panel-heading"><div><h2>Candidatures par offre</h2><p>Une vue claire de vos opportunités</p></div><Link to="/entreprise/offres">Voir les offres <ArrowRight size={17} /></Link></div>
            <div className="company-chart-legend"><span><i /> Candidatures reçues</span><span><i /> Profils sélectionnés</span></div>
            {stats?.offersBreakdown.length ? (
              <div className="company-chart" role="img" aria-label="Graphique des candidatures reçues et profils sélectionnés par offre">
                {stats.offersBreakdown.slice(0, 5).map((offer) => {
                  const highest = Math.max(1, ...stats.offersBreakdown.map((item) => item.applications))
                  return <div className="company-chart-column" key={offer.id}>
                    <div className="company-chart-bars">
                      <span className="company-chart-bar received" style={{ height: `${Math.max(3, offer.applications / highest * 100)}%` }} title={`${offer.applications} candidature(s)`} />
                      <span className="company-chart-bar selected" style={{ height: `${Math.max(3, offer.shortlisted / highest * 100)}%` }} title={`${offer.shortlisted} présélectionnée(s)`} />
                    </div>
                    <span className="company-chart-label">{offer.title}</span>
                  </div>
                })}
              </div>
            ) : <div className="company-dashboard-empty">Aucune offre n’a encore reçu de candidature.</div>}
          </section>
          <section className="company-dashboard-panel company-talent-panel">
            <div className="company-panel-heading"><div><h2>Les talents à découvrir</h2><p>Les meilleures correspondances parmi vos candidatures.</p></div><span className="company-ai-tag">IA explicable</span></div>
            {stats?.candidates.filter((candidate) => candidate.aiScore != null).sort((a, b) => b.aiScore - a.aiScore).slice(0, 3).length ? (
              <>
                <div className="company-talent-list">
                  {stats.candidates.filter((candidate) => candidate.aiScore != null).sort((a, b) => b.aiScore - a.aiScore).slice(0, 3).map((candidate) => (
                    <Link to={`/entreprise/candidats/${candidate.id}`} className="company-talent-row" key={candidate.id}>
                      <span className="company-talent-avatar">{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                      <span><strong>{candidate.studentName}</strong><small>{candidate.university || candidate.offerTitle}</small></span>
                      <b>{candidate.aiScore}<small>/100</small></b>
                    </Link>
                  ))}
                </div>
                <Link className="company-panel-link" to="/entreprise/classement">Voir le classement intelligent <ArrowRight size={17} /></Link>
              </>
            ) : <div className="company-dashboard-empty">Lancez une analyse dans le laboratoire IA pour découvrir les meilleures correspondances.</div>}
          </section>
          <section className="company-dashboard-panel company-recent-panel">
            <div className="company-panel-heading"><div><h2>Dernières candidatures</h2><p>Les dernières nouvelles de votre recrutement.</p></div><Link to="/entreprise/candidatures">Tout voir <ArrowRight size={17} /></Link></div>
            {stats?.candidates.length ? <div className="company-table-scroll">
              <table className="company-applications-table">
                <thead><tr><th>Candidat</th><th>Offre de stage</th><th>Score IA</th><th>Statut</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>{stats.candidates.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5).map((candidate) => (
                  <tr key={candidate.id}>
                    <td><span className="company-table-candidate"><i>{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</i><span><strong>{candidate.studentName}</strong><small>{candidate.university || 'Établissement non renseigné'}</small></span></span></td>
                    <td>{candidate.offerTitle}</td>
                    <td><span className="company-score">{candidate.aiScore == null ? '—' : `${candidate.aiScore} /100`}</span></td>
                    <td><span className={`company-status ${candidate.status?.toLowerCase()}`}>{({ SUBMITTED: 'Envoyée', UNDER_REVIEW: 'En cours d’étude', SHORTLISTED: 'Présélectionnée', ACCEPTED: 'Acceptée', REJECTED: 'Refusée' })[candidate.status] || candidate.status}</span></td>
                    <td><Link aria-label={`Consulter le profil de ${candidate.studentName}`} to={`/entreprise/candidats/${candidate.id}`}><ArrowRight size={18} /></Link></td>
                  </tr>
                ))}</tbody>
              </table>
            </div> : <div className="company-dashboard-empty">Vos nouvelles candidatures apparaîtront ici.</div>}
          </section>
        </div>
      </section>
    </main>
  )
}
