import { useEffect, useState } from 'react'
import { LayoutDashboard, Users, BriefcaseBusiness, FileText, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import NotificationCenter from '../../components/NotificationCenter'
import { listAdminUsers } from '../../services/auth'
import { listApplicationsForOffers, listOffers } from '../../services/workspace'

export default function AdminDashboard() {
  const { logout, profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const today = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  const fullName = profile?.fullName || 'Administrateur'
  const firstName = fullName.split(' ')[0]
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.ADMIN_LOGIN, { replace: true })
  }

  useEffect(() => {
    let active = true
    Promise.all([listAdminUsers(), listOffers()])
      .then(async ([users, offers]) => {
        const applications = await listApplicationsForOffers(offers)
        if (!active) return
        setStats({
          students: users.filter((user) => user.role === 'STUDENT').length,
          companies: users.filter((user) => user.role === 'COMPANY').length,
          publishedOffers: offers.filter((offer) => offer.status === 'PUBLISHED').length,
          applications: applications.length,
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => { active = false }
  }, [])

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.ADMIN_DASHBOARD}>
          <span className="dashboard-logo">✦</span>
          <strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile">
          <span>{initials}</span>
          <div><strong>{fullName}</strong><small>Espace administrateur</small></div>
        </div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link className="active" to={PATHS.ADMIN_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/admin/utilisateurs"><Users size={19} /> Utilisateurs</Link>
          <Link to="/admin/entreprises"><BriefcaseBusiness size={19} /> Entreprises</Link>
          <Link to="/admin/offres"><FileText size={19} /> Toutes les offres</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Espace administrateur &nbsp;›&nbsp; <strong>Tableau de bord</strong></span>
          <div>
            <span className="dashboard-role">ESPACE ADMINISTRATEUR</span>
            <NotificationCenter />
            <span className="dashboard-avatar">{initials}</span>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div>
              <span>VOTRE AVENIR PREND FORME ICI</span>
              <h1>Bonjour {firstName}, bienvenue !</h1>
              <p>Les bonnes opportunités. Les bons talents. Au bon endroit.</p>
            </div>
            <div className="dashboard-date">▣ {today}</div>
          </div>

          <article className="dashboard-banner">
            <span>✦ UNE PLATEFORME, UNE VISION</span>
            <h2>Faire grandir les opportunités, ensemble.</h2>
            <p>Connectez les ambitions d’aujourd’hui aux réussites de demain.</p>
            <Link to="/admin/entreprises">Explorer les opportunités <ArrowRight size={18} /></Link>
          </article>

          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="dashboard-metrics">
            <article>
              <span className="metric-icon"><Users size={20} /></span>
              <p>Étudiants</p><strong>{stats ? stats.students : '—'}</strong><small>Comptes enregistrés</small>
            </article>
            <article>
              <span className="metric-icon"><BriefcaseBusiness size={20} /></span>
              <p>Entreprises</p><strong>{stats ? stats.companies : '—'}</strong><small>Comptes enregistrés</small>
            </article>
            <article>
              <span className="metric-icon"><ShieldCheck size={20} /></span>
              <p>Offres publiées</p><strong>{stats ? stats.publishedOffers : '—'}</strong><small>Offres actives sur la plateforme</small>
            </article>
            <article>
              <span className="metric-icon"><Sparkles size={20} /></span>
              <p>Candidatures</p><strong>{stats ? stats.applications : '—'}</strong><small>Enregistrées sur la plateforme</small>
            </article>
          </div>
        </div>
      </section>
    </main>
  )
}
