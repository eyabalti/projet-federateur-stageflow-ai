import { useEffect, useState } from 'react'
import { BriefcaseBusiness, LayoutDashboard, Search, Users, FileText } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import NotificationCenter from '../../components/NotificationCenter'
import { listApplicationsForOffers, listOffers, setOfferStatus } from '../../services/workspace'

export default function AdminOffers() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offers, setOffers] = useState([])
  const [candidateCounts, setCandidateCounts] = useState({})
  const [search, setSearch] = useState('')
  const [company, setCompany] = useState('')
  const [domain, setDomain] = useState('')
  const [location, setLocation] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const fullName = profile?.fullName || 'Administrateur'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    listOffers()
      .then(async (items) => {
        const applications = await listApplicationsForOffers(items)
        setOffers(items)
        const counts = {}
        applications.forEach((application) => {
          counts[application.offerId] = (counts[application.offerId] || 0) + 1
        })
        setCandidateCounts(counts)
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  const disconnect = () => {
    logout()
    navigate(PATHS.ADMIN_LOGIN, { replace: true })
  }

  const changeStatus = async (offer) => {
    try {
      const nextStatus = offer.status === 'PENDING_APPROVAL'
        ? 'PUBLISHED'
        : offer.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED'
      const updated = await setOfferStatus(offer.id, nextStatus, profile?.userId)
      setOffers((current) => current.map((item) => item.id === updated.id ? updated : item))
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const filtered = offers.filter((offer) =>
    `${offer.title} ${offer.companyName || ''} ${offer.location || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
    && (!company || offer.companyName === company)
    && (!domain || offer.domain === domain)
    && (!location || offer.location === location)
    && (!status || offer.status === status),
  )
  const rejectOffer = async (offer) => {
    try {
      const updated = await setOfferStatus(offer.id, 'REJECTED', profile?.userId)
      setOffers((current) => current.map((item) => item.id === updated.id ? updated : item))
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.ADMIN_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{fullName}</strong><small>Espace administrateur</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.ADMIN_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/admin/utilisateurs"><Users size={19} /> Utilisateurs</Link>
          <Link to="/admin/entreprises"><BriefcaseBusiness size={19} /> Entreprises</Link>
          <Link className="active" to="/admin/offres"><FileText size={19} /> Toutes les offres</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace administrateur &nbsp;›&nbsp; <strong>Toutes les offres</strong></span><div><NotificationCenter /><span className="dashboard-avatar">{initials}</span></div></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span>STAGEFLOW AI · ESPACE ADMINISTRATEUR</span><h1>Toutes les offres</h1><p>Supervisez les publications de toutes les entreprises.</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="offer-filters admin-offer-filters">
            <label className="offer-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Offre, entreprise, ville..." /></label>
            <select aria-label="Filtrer par entreprise" value={company} onChange={(event) => setCompany(event.target.value)}>
              <option value="">Toutes les entreprises</option>
              {[...new Set(offers.map((offer) => offer.companyName).filter(Boolean))].sort().map((name) => <option key={name}>{name}</option>)}
            </select>
            <select aria-label="Filtrer par domaine" value={domain} onChange={(event) => setDomain(event.target.value)}>
              <option value="">Tous les domaines</option>
              {[...new Set(offers.map((offer) => offer.domain).filter(Boolean))].sort().map((value) => <option key={value}>{value}</option>)}
            </select>
            <select aria-label="Filtrer par ville" value={location} onChange={(event) => setLocation(event.target.value)}>
              <option value="">Toutes les villes</option>
              {[...new Set(offers.map((offer) => offer.location).filter(Boolean))].sort().map((value) => <option key={value}>{value}</option>)}
            </select>
            <select aria-label="Filtrer par statut" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Tous les statuts</option><option value="PENDING_APPROVAL">À valider</option><option value="PUBLISHED">Publiées</option><option value="CLOSED">Désactivées</option><option value="DRAFT">Brouillons</option><option value="REJECTED">Refusées</option><option value="REMOVED">Retirées</option>
            </select>
            <strong>{filtered.length} offres</strong>
          </div>
          <div className="offer-grid">
            {filtered.map((offer) => (
              <article className="offer-card" key={offer.id}>
                <div className="offer-card-head">
                  <span className="offer-company-logo">{(offer.companyName || 'E').slice(0, 1).toUpperCase()}</span>
                  <span className={offer.status === 'PUBLISHED' ? 'status-active' : 'status-pending'}>
                    {{ PENDING_APPROVAL: 'À valider', PUBLISHED: 'Publiée', CLOSED: 'Désactivée', DRAFT: 'Brouillon', REJECTED: 'Refusée', REMOVED: 'Retirée' }[offer.status] || offer.status}
                  </span>
                </div>
                <h2>{offer.title}</h2>
                <p className="offer-meta">{offer.companyName || 'Entreprise'} · {offer.location || 'Ville non renseignée'} · {offer.duration || 'Durée non renseignée'}</p>
                <div className="offer-tags">{offer.domain && <span>{offer.domain}</span>}<span>{candidateCounts[offer.id] || 0} candidatures</span></div>
                <footer>
                  {offer.status === 'PENDING_APPROVAL' ? <>
                    <button className="approve-button" type="button" onClick={() => changeStatus(offer)}>Valider et publier</button>
                    <button className="disable-button" type="button" onClick={() => rejectOffer(offer)}>Refuser</button>
                  </> : offer.status !== 'REMOVED' && offer.status !== 'REJECTED' && <button type="button" onClick={() => changeStatus(offer)}>
                    {offer.status === 'PUBLISHED' ? 'Désactiver' : 'Activer'}
                  </button>}
                </footer>
              </article>
            ))}
          </div>
          {filtered.length === 0 && <div className="admin-empty">Aucune offre disponible.</div>}
        </div>
      </section>
    </main>
  )
}
