import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, FileText, LayoutDashboard, User } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { createApplication, getOffer } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

export default function OfferDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const [offer, setOffer] = useState(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [cvFile, setCvFile] = useState(null)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const fullName = profile?.fullName || 'Étudiant'
  const initials = fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const disconnect = () => {
    logout()
    navigate(PATHS.STUDENT_LOGIN, { replace: true })
  }

  useEffect(() => { getOffer(id).then(setOffer).catch((requestError) => setError(requestError.message)) }, [id])

  const apply = async () => {
    setError('')
    if (cvFile && cvFile.size > 10 * 1024 * 1024) {
      setError('Votre CV ne doit pas dépasser 10 Mo.')
      return
    }
    setSubmitting(true)
    try {
      await createApplication({ offerId: id, studentId: profile?.userId, coverLetter, cv: cvFile })
      setSent(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!offer) return <main className="offer-detail-loading">{error || 'Chargement...'}</main>

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.STUDENT_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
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
        <header className="dashboard-topbar"><span>Espace étudiant &nbsp;›&nbsp; <strong>Détail de l’offre</strong></span><WorkspaceNotificationBell role="student" /></header>
        <div className="dashboard-content offer-detail-page">
          <button className="offer-back" type="button" onClick={() => navigate('/etudiant/offres')}><ArrowLeft size={17} /> Toutes les offres</button>
          <section className="offer-detail-card">
            <div className="offer-detail-title"><span className="offer-company-logo">{(offer.companyName || 'E').slice(0, 1).toUpperCase()}</span><div><small>{offer.companyName || 'Entreprise StageFlow'}</small><h1>{offer.title}</h1></div></div>
            <h2>Vos missions</h2>
            <ul className="mission-list">
              {String(offer.description).split('. ').filter(Boolean).map((mission) => <li key={mission}><Check size={17} /> {mission}</li>)}
            </ul>
            <h2>Les compétences recherchées</h2>
            <div className="offer-tags">{[offer.domain, 'React', 'Git'].filter(Boolean).map((tag) => <span key={tag}>{tag}</span>)}</div>
            <h2>À propos de l’entreprise</h2>
            <p>{offer.companyName || 'Entreprise partenaire'} · {offer.domain || 'Secteur non précisé'} · {offer.location || 'Localisation non précisée'}</p>
          </section>
          <section className="offer-essential">
            <h2>L’essentiel de l’offre</h2>
            <dl><div><dt>Localisation</dt><dd>{offer.location || 'Tunis'}</dd></div><div><dt>Type de stage</dt><dd>PFE</dd></div><div><dt>Durée</dt><dd>{offer.duration || '6 mois'}</dd></div><div><dt>Niveau demandé</dt><dd>Bac +5</dd></div></dl>
          </section>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          {sent ? (
            <div className="application-success"><Check size={20} /> Votre candidature et votre CV PDF ont été envoyés à l’entreprise.</div>
          ) : (
            <div className="application-letter">
              <label htmlFor="applicationCv">Votre CV (PDF facultatif)</label>
              <input
                id="applicationCv"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => {
                  const selectedFile = event.target.files?.[0] || null
                  if (selectedFile && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
                    setCvFile(null)
                    setError('Le CV doit être un fichier PDF.')
                    return
                  }
                  setCvFile(selectedFile)
                  setError('')
                }}
              />
              {cvFile && <small>{cvFile.name} · {(cvFile.size / 1024 / 1024).toFixed(2)} Mo</small>}
              <small>Vous pouvez joindre un PDF de 10 Mo maximum. Sans CV, l’entreprise verra « CV manquant ».</small>
              <label htmlFor="coverLetter">Lettre de motivation (facultatif)</label>
              <textarea id="coverLetter" value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} placeholder="Parlez-nous de votre motivation..." />
              <button type="button" className="student-auth-submit" onClick={apply} disabled={submitting}>
                {submitting ? 'Envoi en cours…' : 'Postuler à cette offre'} <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
