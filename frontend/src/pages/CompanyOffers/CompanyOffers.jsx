import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, LayoutDashboard, MapPin, Plus, Search, Settings, Sparkles, Users, FileText } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listCompanyOffers, listOfferApplications, setOfferStatus } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function CompanyOffers() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offers, setOffers] = useState([])
  const [search, setSearch] = useState('')
  const [candidateCounts, setCandidateCounts] = useState({})
  const [error, setError] = useState('')
  const companyName = profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  useEffect(() => {
    if (!profile?.userId) return
    listCompanyOffers(profile.userId)
      .then(async (items) => {
        setOffers(items)
        const counts = {}
        await Promise.all(items.map(async (offer) => {
          counts[offer.id] = (await listOfferApplications(offer.id)).length
        }))
        setCandidateCounts(counts)
      })
      .catch((requestError) => setError(requestError.message))
  }, [profile?.userId])

  const toggleStatus = async (offer) => {
    try {
      const status = offer.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED'
      const updated = await setOfferStatus(offer.id, status, profile?.userId)
      setOffers((current) => current.map((item) => item.id === updated.id ? updated : item))
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const filtered = offers.filter((offer) => `${offer.title} ${offer.domain}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{companyName}</strong><small>Espace entreprise</small></div></div>
        <nav><span className="dashboard-nav-label">ESPACE DE TRAVAIL</span><Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link><Link className="active" to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link><Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link><Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link><Link to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link><Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link><Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link><Link to="/entreprise/candidats-selectionnes"><FileText size={19} /> Candidats présélectionnés</Link><Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link></nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace entreprise &nbsp;›&nbsp; <strong>Gestion des offres</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span>VOTRE AVENIR PREND FORME ICI</span><h1>Gestion des offres</h1><p>Centralisez vos opportunités et candidatures.</p></div><button className="dashboard-date publish-button" type="button" onClick={() => navigate('/entreprise/offres/ajouter')}><Plus size={18} /> Publier une offre</button></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="offer-filters"><label className="offer-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Intitulé du stage, mot-clé..." /></label><strong>{filtered.length} offres</strong></div>
          <div className="offer-grid">
            {filtered.map((offer) => (
              <article className="offer-card" key={offer.id}>
                <div className="offer-card-head"><span className="offer-company-logo">{initials}</span><span className={offer.status === 'PUBLISHED' ? 'status-active' : 'status-pending'}>{{ PENDING_APPROVAL: 'En attente de validation', PUBLISHED: 'Publiée', CLOSED: 'Fermée', DRAFT: 'Brouillon', REJECTED: 'Refusée', REMOVED: 'Retirée' }[offer.status] || offer.status}</span></div>
                <h2>{offer.title}</h2><p className="offer-meta"><MapPin size={16} /> {offer.location || 'Tunis'} <span>· {offer.duration || 'Durée à définir'}</span></p>
                <div className="offer-tags">{offer.domain && <span>{offer.domain}</span>}</div>
                <footer>
                  <button type="button" onClick={() => navigate(`/entreprise/offres/${offer.id}/candidats`)}>
                    {candidateCounts[offer.id] || 0} candidats <ArrowRight size={17} />
                  </button>
                  {['PUBLISHED', 'CLOSED'].includes(offer.status) && <button type="button" onClick={() => toggleStatus(offer)}>{offer.status === 'PUBLISHED' ? 'Fermer' : 'Réactiver'}</button>}
                  {offer.status === 'PENDING_APPROVAL' && <small>L’administrateur doit valider cette offre avant sa publication.</small>}
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
