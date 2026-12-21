import { useState } from 'react'
import { BriefcaseBusiness, LayoutDashboard, Plus, Settings, Sparkles, Users, FileText } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { createOffer } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function OfferForm() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const companyName = profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    if (!profile?.userId) {
      setError('Votre identifiant entreprise est manquant. Déconnectez-vous puis reconnectez-vous.')
      return
    }
    try {
      const offer = await createOffer({
        title: form.get('title'),
        domain: form.get('domain'),
        level: form.get('level'),
        duration: form.get('duration'),
        location: form.get('location'),
        places: form.get('places'),
        description: form.get('description'),
        missions: form.get('missions'),
        companyId: profile?.userId,
      })
      setSubmitted(offer.status === 'PENDING_APPROVAL')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{companyName}</strong><small>Espace entreprise</small></div></div>
        <nav><span className="dashboard-nav-label">ESPACE DE TRAVAIL</span><Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link><Link className="active" to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link><Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link><Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link><Link to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link><Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link><Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link><Link to="/entreprise/candidats-selectionnes"><FileText size={19} /> Candidats présélectionnés</Link><Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link></nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace entreprise &nbsp;›&nbsp; <strong>Ajouter une offre</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content offer-form-page">
          <div className="dashboard-welcome"><div><span>STAGEFLOW AI · ESPACE ENTREPRISE</span><h1>Ajouter une offre</h1><p>Présentez votre stage et trouvez le bon talent.</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          {submitted && <div className="application-success" role="status">
            Votre offre a été envoyée à l’administrateur. Elle sera visible aux étudiants et aux entreprises après validation.
            <button type="button" onClick={() => navigate('/entreprise/offres')}>Voir mes offres</button>
          </div>}
          <form className="offer-form-card" onSubmit={submit}>
            <h2>Une opportunité qui donne envie.</h2>
            <div className="offer-form-grid">
              <label>Titre de l’offre<input name="title" required /></label>
              <label>Domaine<input name="domain" required /></label>
              <label>Niveau d’études<input name="level" placeholder="Bac +5" /></label>
              <label>Durée<input name="duration" placeholder="6 mois" /></label>
              <label>Localisation<input name="location" required /></label>
              <label>Nombre de places<input name="places" type="number" min="1" defaultValue="1" /></label>
              <label>Date limite<input name="deadline" type="date" /></label>
              <label>Compétences requises<input name="skills" placeholder="React, TypeScript, Git" /></label>
              <label className="full-field">Type de stage<select name="type" defaultValue="PFE"><option>PFE</option><option>Stage d’été</option><option>Stage d’initiation</option><option>Alternance</option></select></label>
              <label className="full-field">Description du stage<textarea name="description" required /></label>
              <label className="full-field">Missions<textarea name="missions" /></label>
            </div>
            <div className="offer-form-actions"><button type="button" className="disable-button" onClick={() => navigate('/entreprise/offres')}>Annuler</button><button type="submit" className="approve-button" disabled={submitted}><Plus size={17} /> {submitted ? 'En attente de validation' : 'Envoyer pour validation'}</button></div>
          </form>
        </div>
      </section>
    </main>
  )
}
