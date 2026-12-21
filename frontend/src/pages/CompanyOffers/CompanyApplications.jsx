import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, LayoutDashboard, Search, Settings, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listCompanyOffers, listOfferApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const statuses = {
  SUBMITTED: 'Envoyée',
  UNDER_REVIEW: 'En cours d’étude',
  SHORTLISTED: 'Présélectionnée',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

export default function CompanyApplications() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offers, setOffers] = useState([])
  const [applications, setApplications] = useState([])
  const [search, setSearch] = useState('')
  const [offerId, setOfferId] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('score')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const companyName = profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour charger les candidatures.')
      setLoading(false)
      return undefined
    }
    let active = true
    listCompanyOffers(profile.userId)
      .then(async (companyOffers) => {
        const groups = await Promise.all(companyOffers.map((offer) => listOfferApplications(offer.id)))
        if (!active) return
        setOffers(companyOffers)
        setApplications(groups.flatMap((items, index) => items.map((item) => ({
          ...item,
          offerTitle: item.offerTitle || companyOffers[index].title,
          offerId: item.offerId || companyOffers[index].id,
        }))))
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [profile?.userId])

  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  const filtered = useMemo(() => applications
    .filter((application) => `${application.studentName || ''} ${application.university || ''} ${application.offerTitle || ''}`
      .toLowerCase().includes(search.toLowerCase()))
    .filter((application) => offerId === 'all' || application.offerId === offerId)
    .filter((application) => status === 'all' || application.status === status)
    .slice()
    .sort((a, b) => sort === 'name'
      ? (a.studentName || '').localeCompare(b.studentName || '', 'fr')
      : (b.aiScore ?? -1) - (a.aiScore ?? -1)), [applications, offerId, search, sort, status])

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{companyName}</strong><small>Espace entreprise</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link>
          <Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link>
          <Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link>
          <Link className="active" to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link>
          <Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
          <Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
          <Link to="/entreprise/candidats-selectionnes"><Users size={19} /> Candidats sélectionnés</Link>
          <Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span><Link to={PATHS.COMPANY_DASHBOARD}>Espace entreprise</Link> &nbsp;›&nbsp; <strong>Candidatures</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>CANDIDATURES REÇUES</span><h1>Toutes les candidatures</h1><p>Retrouvez les profils et suivez leur avancement pour chaque offre.</p></div>
            <Link className="dashboard-date publish-button" to="/entreprise/offres/ajouter">＋ Publier une offre</Link>
          </div>
          <div className="company-ai-notice"><Sparkles size={19} /><span>Les scores IA sont indicatifs. La décision finale appartient toujours au recruteur.</span></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <section className="company-candidate-browser">
            <div className="company-browser-filters">
              <label className="company-browser-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Un candidat, une compétence…" /></label>
              <select aria-label="Filtrer par offre" value={offerId} onChange={(event) => setOfferId(event.target.value)}>
                <option value="all">Toutes les offres</option>
                {offers.map((offer) => <option value={offer.id} key={offer.id}>{offer.title}</option>)}
              </select>
              <select aria-label="Filtrer par statut" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">Tous les statuts</option>
                {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <select aria-label="Trier les candidatures" value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="score">Score décroissant</option>
                <option value="name">Nom du candidat</option>
              </select>
            </div>
            <div className="company-table-scroll">
              <table className="company-applications-table">
                <thead><tr><th>Candidat</th><th>Offre de stage</th><th>Score IA</th><th>Statut</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>{filtered.map((candidate) => (
                  <tr key={candidate.id}>
                    <td><span className="company-table-candidate"><i>{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</i><span><strong>{candidate.studentName}</strong><small>{candidate.university || candidate.studyLevel || 'Établissement non renseigné'}</small></span></span></td>
                    <td>{candidate.offerTitle}</td>
                    <td><span className="company-score">{candidate.aiScore == null ? '—' : `${candidate.aiScore} /100`}</span></td>
                    <td><span className={`company-status ${candidate.status?.toLowerCase()}`}>{statuses[candidate.status] || candidate.status}</span>
                      {candidate.cvReviewStatus === 'MISSING' && <small className="cv-review-label missing">CV manquant</small>}
                      {candidate.cvReviewStatus === 'INAPPROPRIATE' && <small className="cv-review-label inappropriate">Contenu inapproprié</small>}
                      {candidate.cvReviewStatus === 'PENDING_REVIEW' && <small className="cv-review-label pending">CV à vérifier</small>}
                    </td>
                    <td><Link aria-label={`Consulter le profil de ${candidate.studentName}`} to={`/entreprise/candidats/${candidate.id}`}><ArrowRight size={18} /></Link></td>
                  </tr>
                ))}</tbody>
              </table>
              {!loading && filtered.length === 0 && <div className="company-dashboard-empty">Aucune candidature ne correspond à ces filtres.</div>}
              {loading && <div className="admin-empty">Chargement des candidatures…</div>}
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}
