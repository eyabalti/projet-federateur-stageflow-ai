import { useEffect, useState } from 'react'
import { ArrowLeft, BriefcaseBusiness, FileText, LayoutDashboard, Settings, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { getApplicationCvUrl, getOffer, listOfferApplications, setApplicationDecision } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const statusLabels = {
  SUBMITTED: 'Envoyée',
  UNDER_REVIEW: 'En cours d’étude',
  SHORTLISTED: 'Présélectionnée',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

export default function CompanyCandidates() {
  const { offerId } = useParams()
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offer, setOffer] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [messages, setMessages] = useState({})
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')
  const companyName = profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  const refreshCandidates = () => listOfferApplications(offerId).then(setCandidates)

  useEffect(() => {
    getOffer(offerId).then(setOffer).catch((requestError) => setError(requestError.message))
    refreshCandidates().catch((requestError) => setError(requestError.message))
  }, [offerId])

  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  const decide = async (candidate, status) => {
    const message = messages[candidate.id] || ''
    if (status === 'REJECTED' && !message.trim()) {
      setError(`Ajoutez un motif de refus pour ${candidate.studentName}.`)
      return
    }
    setSavingId(candidate.id)
    setError('')
    try {
      const updated = await setApplicationDecision(candidate.id, {
        companyId: profile?.userId,
        status,
        message,
      })
      setCandidates((current) => current.map((item) => item.id === updated.id ? updated : item))
      setMessages((current) => ({ ...current, [candidate.id]: updated.decisionMessage || '' }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingId('')
    }
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{companyName}</strong><small>Espace entreprise</small></div></div>
        <nav><span className="dashboard-nav-label">ESPACE DE TRAVAIL</span><Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link><Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link><Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link><Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link><Link className="active" to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link><Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link><Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link><Link to="/entreprise/candidats-selectionnes"><FileText size={19} /> Candidats présélectionnés</Link><Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link></nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Espace entreprise &nbsp;›&nbsp; <strong>Candidats</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content">
          <button type="button" className="offer-back" onClick={() => navigate('/entreprise/candidatures')}><ArrowLeft size={17} /> Retour aux candidatures</button>
          <div className="dashboard-welcome"><div><span>CANDIDATURES REÇUES</span><h1>{offer?.title || 'Candidats'}</h1><p>{candidates.length} candidature(s) · CV PDF, analyse indicative et décision humaine.</p></div></div>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          <div className="candidate-review-list">
            {candidates.map((candidate) => (
              <article className="candidate-review-card" key={candidate.id}>
                <header>
                  <div className="admin-user-name"><span>{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><strong>{candidate.studentName}</strong><small>{candidate.university || 'Établissement non renseigné'} · {candidate.studyLevel || 'Niveau non renseigné'}</small><small>{candidate.studentEmail}</small></div></div>
                  <span className={candidate.status === 'ACCEPTED' || candidate.status === 'SHORTLISTED' ? 'status-active' : 'status-pending'}>{statusLabels[candidate.status] || candidate.status}</span>
                </header>
                <section className="candidate-review-score">
                  <strong>Score de correspondance</strong>
                  <b>{candidate.aiScore == null ? '—' : `${candidate.aiScore}/100`}</b>
                  <p>{candidate.aiScore == null
                    ? 'CV pas encore analysé. Le score IA est indicatif et ne décide pas de l’acceptation.'
                    : `Compétences ${candidate.aiScoreSkills}/60 · Expériences ${candidate.aiScoreExperience}/25 · Projets ${candidate.aiScoreProjects}/10 · Formation ${candidate.aiScoreEducation}/5.`}</p>
                  {candidate.analysisRubricName && <p>Grille utilisée : {candidate.analysisRubricName} · version {candidate.analysisRubricVersion}</p>}
                  {candidate.missingSkills?.length > 0 && <p>Compétences non repérées : {candidate.missingSkills.join(', ')}.</p>}
                  {candidate.analysisDetails?.length > 0 && <details className="candidate-analysis-details">
                    <summary>Voir le calcul critère par critère</summary>
                    <ul className="analysis-criteria-list">
                      {candidate.analysisDetails.map((criterion) => <li key={`${criterion.category}-${criterion.name}`}>
                        <span><b>{criterion.name}</b> · {criterion.awardedPoints}/{criterion.maxPoints} pts</span>
                        <small>Éléments repérés : {criterion.evidence?.length ? criterion.evidence.join(', ') : 'aucun'}</small>
                        <small>{criterion.explanation}</small>
                      </li>)}
                    </ul>
                  </details>}
                </section>
                {candidate.status === 'REJECTED' && candidate.decisionMessage && <p className="candidate-decision-message"><strong>Motif transmis au candidat :</strong> {candidate.decisionMessage}</p>}
                <div className="candidate-review-actions">
                  {candidate.cvId && <a href={getApplicationCvUrl(candidate.id)} target="_blank" rel="noreferrer"><FileText size={17} /> Voir le CV PDF</a>}
                  <button type="button" onClick={() => navigate(`/entreprise/laboratoire?offerId=${offerId}&applicationId=${candidate.id}`)} disabled={!candidate.cvId}><Sparkles size={17} /> {candidate.aiScore == null ? 'Analyser ce CV' : 'Relancer l’analyse'}</button>
                </div>
                <label className="candidate-decision-field">
                  Message envoyé à l’étudiant
                  <textarea value={messages[candidate.id] ?? candidate.decisionMessage ?? ''} onChange={(event) => setMessages((current) => ({ ...current, [candidate.id]: event.target.value }))} placeholder="Expliquez votre décision ou les prochaines étapes…" maxLength={2000} />
                </label>
                <footer className="candidate-review-actions">
                  <button type="button" onClick={() => decide(candidate, 'SHORTLISTED')} disabled={savingId === candidate.id}>{savingId === candidate.id ? 'Enregistrement…' : 'Présélectionner'}</button>
                  <button type="button" className="approve-button" onClick={() => decide(candidate, 'ACCEPTED')} disabled={savingId === candidate.id}>Accepter</button>
                  <button type="button" className="disable-button" onClick={() => decide(candidate, 'REJECTED')} disabled={savingId === candidate.id}>Refuser</button>
                </footer>
              </article>
            ))}
            {candidates.length === 0 && <div className="admin-empty">Aucune candidature pour cette offre.</div>}
          </div>
        </div>
      </section>
    </main>
  )
}
