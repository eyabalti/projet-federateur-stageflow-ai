import { useEffect, useMemo, useState } from 'react'
import { BriefcaseBusiness, FileText, LayoutDashboard, Search, ShieldCheck, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listAdminUsers, setUserActive, setUserApproval } from '../../services/auth'
import NotificationCenter from '../../components/NotificationCenter'

export default function AdminUsers({ roleFilter = 'all' }) {
  const { logout, profile } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const isCompanyPage = roleFilter === 'company'

  const loadUsers = async () => {
    try {
      setUsers(await listAdminUsers())
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const filtered = useMemo(() => users.filter((user) => {
    if (isCompanyPage && user.role !== 'COMPANY') return false
    if (!isCompanyPage && user.role !== 'STUDENT') return false
    const haystack = `${user.fullName} ${user.email} ${user.companyName || ''}`.toLowerCase()
    return haystack.includes(search.toLowerCase())
  }), [users, search, isCompanyPage])

  const changeApproval = async (user, approved) => {
    try {
      const updated = await setUserApproval(user.id, approved)
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const changeActive = async (user) => {
    try {
      const updated = await setUserActive(user.id, !user.active)
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const fullName = profile?.fullName || 'Administrateur'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.ADMIN_LOGIN, { replace: true })
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.HOME}>
          <span className="dashboard-logo">✦</span>
          <strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile">
          <span>{initials}</span>
          <div><strong>{fullName}</strong><small>Espace administrateur</small></div>
        </div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.ADMIN_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link className={!isCompanyPage ? 'active' : ''} to="/admin/utilisateurs"><Users size={19} /> Utilisateurs</Link>
          <Link className={isCompanyPage ? 'active' : ''} to="/admin/entreprises"><BriefcaseBusiness size={19} /> Entreprises</Link>
          <Link to="/admin/offres"><FileText size={19} /> Toutes les offres</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Espace administrateur &nbsp;›&nbsp; <strong>{isCompanyPage ? 'Entreprises' : 'Utilisateurs'}</strong></span>
          <div><span className="dashboard-role">ESPACE ADMINISTRATEUR</span><NotificationCenter /><span className="dashboard-avatar">{initials}</span></div>
        </header>

        <div className="dashboard-content admin-management">
          <div className="dashboard-welcome">
            <div>
              <span>STAGEFLOW AI · ESPACE ADMINISTRATEUR</span>
              <h1>{isCompanyPage ? 'Entreprises' : 'Utilisateurs'}</h1>
              <p>Approuvez les accès et gérez l’état des comptes.</p>
            </div>
          </div>

          {error && <p className="auth-login-error" role="alert">{error}</p>}

          <div className="admin-search">
            <Search size={19} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isCompanyPage ? 'Rechercher une entreprise...' : 'Rechercher par nom, e-mail ou rôle...'}
            />
          </div>

          <div className="admin-users-card">
            <div className="admin-users-head">
              <strong>{isCompanyPage ? 'Entreprise' : 'Utilisateur'}</strong>
              <strong>Rôle</strong>
              <strong>État</strong>
              <strong>Action</strong>
            </div>
            {filtered.map((user) => (
              <div className="admin-user-row" key={user.id}>
                <div className="admin-user-name">
                  <span>{(user.fullName || user.companyName || '?').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                  <div>
                    <strong>{user.companyName || user.fullName}</strong>
                    <small>{user.email}</small>
                  </div>
                </div>
                <span>{user.role === 'STUDENT' ? 'Étudiant' : 'Entreprise'}</span>
                <span className={user.approved && user.active ? 'status-active' : 'status-pending'}>
                  {user.approved ? (user.active ? 'Actif' : 'Désactivé') : 'En attente'}
                </span>
                <div className="admin-user-actions">
                  {!user.approved ? (
                    <button type="button" className="approve-button" onClick={() => changeApproval(user, true)}>
                      <ShieldCheck size={17} /> Approuver
                    </button>
                  ) : (
                    <button type="button" className="disable-button" onClick={() => changeActive(user)}>
                      {user.active ? 'Désactiver' : 'Activer'}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="admin-empty">Aucun compte à afficher.</div>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
