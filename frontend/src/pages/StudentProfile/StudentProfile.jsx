import { useEffect, useState } from 'react'
import { BriefcaseBusiness, FileText, LayoutDashboard, Save, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { getStudentProfile, updateStudentProfile } from '../../services/auth'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const emptyProfile = {
  fullName: '',
  email: '',
  phone: '',
  university: '',
  studyLevel: '',
  skills: '',
  address: '',
}

export default function StudentProfile() {
  const { profile, logout, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const fullName = values.fullName || profile?.fullName || 'Étudiant'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant étudiant manquant. Reconnectez-vous pour charger votre profil.')
      setLoading(false)
      return undefined
    }
    let active = true
    getStudentProfile(profile.userId)
      .then((data) => {
        if (active) setValues({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          university: data.university || '',
          studyLevel: data.studyLevel || '',
          skills: data.skills || '',
          address: data.address || '',
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [profile?.userId])

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const updated = await updateStudentProfile(profile.userId, values)
      const next = { ...values, ...updated }
      setValues({
        fullName: next.fullName || '',
        email: next.email || '',
        phone: next.phone || '',
        university: next.university || '',
        studyLevel: next.studyLevel || '',
        skills: next.skills || '',
        address: next.address || '',
      })
      updateProfile(next)
      setSaved(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const disconnect = () => {
    logout()
    navigate(PATHS.STUDENT_LOGIN, { replace: true })
  }
  const updateField = (event) => {
    setSaved(false)
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.STUDENT_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{fullName}</strong><small>Espace étudiant</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link>
          <Link to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link>
          <Link className="active" to="/etudiant/profil"><User size={19} /> Mon profil</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace étudiant &nbsp;›&nbsp; <strong>Mon profil</strong></span><div className="dashboard-topbar-actions"><WorkspaceNotificationBell role="student" /><span className="dashboard-avatar">{initials}</span></div></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span>STAGEFLOW AI · ESPACE ÉTUDIANT</span><h1>Mon profil</h1><p>Tout ce dont vous avez besoin, dans un espace simple et intelligent.</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          {loading ? <div className="admin-empty">Chargement du profil…</div> : (
            <form className="company-profile-card student-profile-card" onSubmit={save}>
              <div className="company-profile-heading">
                <span className="student-profile-avatar">{initials}</span>
                <div><h2>Un profil à votre image.</h2><p>Mettez en lumière votre parcours et vos ambitions.</p></div>
                <span className="company-profile-tag"><User size={17} /> Espace étudiant</span>
              </div>
              <div className="company-profile-fields">
                <label>Nom et prénom<input name="fullName" value={values.fullName} onChange={updateField} required maxLength={150} /></label>
                <label>Adresse e-mail<input name="email" type="email" value={values.email} onChange={updateField} required maxLength={255} /></label>
                <label>Téléphone<input name="phone" type="tel" value={values.phone} onChange={updateField} maxLength={50} /></label>
                <label>Formation et établissement<input name="university" value={values.university} onChange={updateField} maxLength={150} /></label>
                <label>Niveau d’études<input name="studyLevel" value={values.studyLevel} onChange={updateField} maxLength={50} placeholder="Bac +5" /></label>
                <label>Localisation<input name="address" value={values.address} onChange={updateField} maxLength={255} placeholder="Tunis" /></label>
                <label className="company-profile-full">Compétences (séparées par des virgules)<input name="skills" value={values.skills} onChange={updateField} placeholder="React, JavaScript, Git" /></label>
              </div>
              <p className="company-profile-note">Vos informations sont enregistrées dans la base de données StageFlow.</p>
              <div className="company-profile-actions">
                {saved && <span role="status">Profil enregistré.</span>}
                <button className="publish-button" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}</button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
