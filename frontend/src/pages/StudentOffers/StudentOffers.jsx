import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, FileText, LayoutDashboard, MapPin, Search, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listOffers } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function StudentOffers() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offers, setOffers] = useState([])
  const [search, setSearch] = useState('')
  const [domain, setDomain] = useState('')
  const [city, setCity] = useState('')
  const [error, setError] = useState('')
  const fullName = profile?.fullName || 'Étudiant'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.STUDENT_LOGIN, { replace: true })
  }

  useEffect(() => {
    listOffers().then(setOffers).catch((requestError) => setError(requestError.message))
  }, [])

  const filtered = useMemo(() => offers.filter((offer) =>
    offer.status === 'PUBLISHED'
    && `${offer.title} ${offer.description}`.toLowerCase().includes(search.toLowerCase())
    && (!domain || offer.domain === domain)
    && (!city || offer.location === city),
  ), [offers, search, domain, city])

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.STUDENT_DASHBOARD}>
          <span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{fullName}</strong><small>Espace étudiant</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link className="active" to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link>
          <Link to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link>
          <Link to="/etudiant/profil"><User size={19} /> Mon profil</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Espace étudiant &nbsp;›&nbsp; <strong>Offres de stage</strong></span>
          <div><span className="dashboard-role">ESPACE ÉTUDIANT</span><WorkspaceNotificationBell role="student" /><span className="dashboard-avatar">{initials}</span></div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>VOTRE AVENIR PREND FORME ICI</span><h1>Offres de stage</h1><p>Découvrez les opportunités adaptées à votre profil.</p></div>
          </div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}

          <div className="offer-filters">
            <label className="offer-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Intitulé du stage, mot-clé..." /></label>
            <select value={domain} onChange={(event) => setDomain(event.target.value)}>
              <option value="">Tous les domaines</option>
              {[...new Set(offers.map((offer) => offer.domain).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}
            </select>
            <select value={city} onChange={(event) => setCity(event.target.value)}>
              <option value="">Toutes les villes</option>
              {[...new Set(offers.map((offer) => offer.location).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}
            </select>
            <strong>{filtered.length} opportunités</strong>
          </div>

          <div className="offer-grid">
            {filtered.map((offer) => (
              <article className="offer-card" key={offer.id}>
                <div className="offer-card-head"><span className="offer-company-logo">{(offer.companyName || 'E').slice(0, 1).toUpperCase()}</span><span className="status-active">Active</span></div>
                <p className="offer-company-name">{offer.companyName || 'Entreprise StageFlow'}</p>
                <h2>{offer.title}</h2>
                <p className="offer-meta"><MapPin size={16} /> {offer.location || 'Tunis'} <span>· {offer.duration || 'Durée à définir'} · PFE</span></p>
                <div className="offer-tags">{[offer.domain, 'Stage'].filter(Boolean).map((tag) => <span key={tag}>{tag}</span>)}</div>
                <footer><span>Offre StageFlow</span><button type="button" onClick={() => navigate(`/etudiant/offres/${offer.id}`)}>Voir détails <ArrowRight size={17} /></button></footer>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
