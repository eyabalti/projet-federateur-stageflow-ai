import { useEffect, useState } from 'react'
import { BriefcaseBusiness, LayoutDashboard, Settings, Sparkles, Users, FileText } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { getCompanyProfile, updateCompanyProfile } from '../../services/auth'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const emptyProfile = {
  companyName: '',
  email: '',
  sector: '',
  address: '',
  phone: '',
  description: '',
}

export default function CompanyProfile() {
  const { profile, logout, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => ({
    ...emptyProfile,
    companyName: profile?.companyName || '',
    email: profile?.email || '',
    sector: profile?.sector || '',
    address: profile?.address || '',
    phone: profile?.phone || '',
    description: profile?.description || '',
  }))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const companyName = values.companyName || profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour charger votre profil.')
      setLoading(false)
      return
    }
    let active = true
    getCompanyProfile(profile.userId)
      .then((data) => {
        if (active) {
          setValues({
            companyName: data.companyName || '',
            email: data.email || '',
            sector: data.sector || '',
            address: data.address || '',
            phone: data.phone || '',
            description: data.description || '',
          })
        }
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

  const updateField = (event) => {
    setSaved(false)
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const updated = await updateCompanyProfile(profile.userId, values)
      const nextValues = {
        companyName: updated.companyName || '',
        email: updated.email || '',
        sector: updated.sector || '',
        address: updated.address || '',
        phone: updated.phone || '',
        description: updated.description || '',
      }
      setValues(nextValues)
      updateProfile(nextValues)
      setSaved(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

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
          <Link to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link>
          <Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
          <Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
          <Link to="/entreprise/candidats-selectionnes"><FileText size={19} /> Candidats présélectionnés</Link>
          <Link className="active" to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace entreprise &nbsp;›&nbsp; <strong>Profil entreprise</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content company-profile-page">
          <div className="dashboard-welcome">
            <div><span>STAGEFLOW AI · ESPACE ENTREPRISE</span><h1>Profil entreprise</h1><p>Présentez votre entreprise aux candidats.</p></div>
          </div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          {loading ? <div className="admin-empty">Chargement du profil…</div> : (
            <form className="company-profile-card" onSubmit={save}>
              <div className="company-profile-heading">
                <span>{initials || 'E'}</span>
                <div><h2>{companyName}</h2><p>Les informations sont enregistrées dans votre profil.</p></div>
                <span className="company-profile-tag"><BriefcaseBusiness size={17} /> Votre entreprise</span>
              </div>
              <div className="company-profile-fields">
                <label>Nom de l’entreprise<input name="companyName" value={values.companyName} onChange={updateField} required /></label>
                <label>Secteur d’activité<input name="sector" value={values.sector} onChange={updateField} placeholder="Technologie" /></label>
                <label>Adresse<input name="address" value={values.address} onChange={updateField} placeholder="Ville, pays" /></label>
                <label>E-mail professionnel<input name="email" type="email" value={values.email} onChange={updateField} required /></label>
                <label>Téléphone<input name="phone" type="tel" value={values.phone} onChange={updateField} /></label>
                <label className="company-profile-full">Description<textarea name="description" value={values.description} onChange={updateField} rows="5" placeholder="Présentez votre activité et votre équipe." /></label>
              </div>
              <p className="company-profile-note">Votre entreprise ne voit que ses propres offres et candidatures.</p>
              <div className="company-profile-actions">
                {saved && <span role="status">Profil enregistré.</span>}
                <button className="publish-button" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer le profil'}</button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
