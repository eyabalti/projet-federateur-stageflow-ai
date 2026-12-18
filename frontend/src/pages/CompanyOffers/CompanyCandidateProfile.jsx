import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, BriefcaseBusiness, Check, FileText, LayoutDashboard, Settings, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { getApplicationCvUrl, listCompanyOffers, listOfferApplications, setApplicationCvReview, setApplicationDecision } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const statusLabels = {
  SUBMITTED: 'Envoyée',
  UNDER_REVIEW: 'En cours d’étude',
  SHORTLISTED: 'Présélectionnée',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

export default function CompanyCandidateProfile() {
  const { applicationId } = useParams()
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [candidate, setCandidate] = useState(null)
  const [offer, setOffer] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cvMessage, setCvMessage] = useState('')
  const companyName = profile?.companyName || 'Entreprise'
  const initials = companyName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const candidateInitials = candidate?.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour consulter ce profil.')
      setLoading(false)
      return undefined
    }
    let active = true
    listCompanyOffers(profile.userId)
      .then(async (companyOffers) => {
        const groups = await Promise.all(companyOffers.map(async (companyOffer) => ({
          offer: companyOffer,
          candidates: await listOfferApplications(companyOffer.id),
        })))
        const match = groups.find((group) => group.candidates.some((item) => item.id === applicationId))
        if (!match) {
          throw new Error('Ce candidat ne fait pas partie des candidatures de votre entreprise.')
        }
        const application = match.candidates.find((item) => item.id === applicationId)
        if (active) {
          setOffer(match.offer)
          setCandidate(application)
          setMessage(application.decisionMessage || '')
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [applicationId, profile?.userId])

  const decide = async (status) => {
    let decisionMessage = message.trim()
    if (status === 'REJECTED' && !decisionMessage) {
      const missingSkills = candidate?.missingSkills || []
      decisionMessage = missingSkills.length
        ? `Après étude de votre candidature pour « ${offer.title} », nous ne pouvons pas y donner suite. Les compétences suivantes n’ont pas été suffisamment mises en évidence dans votre CV : ${missingSkills.join(', ')}. Merci pour votre intérêt et bonne continuation dans vos recherches.`
        : `Après étude de votre candidature pour « ${offer.title} », nous ne pouvons malheureusement pas y donner suite. Votre profil ne correspond pas suffisamment aux critères de cette offre. Merci pour votre intérêt et bonne continuation dans vos recherches.`
      setMessage(decisionMessage)
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const updated = await setApplicationDecision(candidate.id, {
        companyId: profile.userId,
        status,
        message: decisionMessage,
      })
      setCandidate(updated)
      setMessage(updated.decisionMessage || decisionMessage)
      setNotice(status === 'REJECTED'
        ? 'Refus enregistré : le motif a été transmis et sera visible dans les candidatures de l’étudiant.'
        : status === 'SHORTLISTED' ? 'Candidat présélectionné.' : 'Décision enregistrée.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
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
          <Link className="active" to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link>
          <Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
          <Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
          <Link to="/entreprise/candidats-selectionnes"><Users size={19} /> Candidats sélectionnés</Link>
          <Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span><Link to={PATHS.COMPANY_DASHBOARD}>Espace entreprise</Link> &nbsp;›&nbsp; <Link to="/entreprise/classement">Candidats</Link> &nbsp;›&nbsp; <strong>Profil</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content">
          <button type="button" className="offer-back" onClick={() => navigate(-1)}><ArrowLeft size={17} /> Retour</button>
          {error && <p className="auth-login-error" role="alert">{error}</p>}
          {notice && <p className="company-decision-notice" role="status">{notice}</p>}
          {loading ? <div className="admin-empty">Chargement du profil candidat…</div> : candidate && offer && (
            <>
              <section className="candidate-profile-hero">
                <span className="candidate-profile-avatar">{candidateInitials}</span>
                <div className="candidate-profile-heading">
                  <span className="section-eyebrow">PROFIL CANDIDAT</span>
                  <h1>{candidate.studentName}</h1>
                  <p>{candidate.university || 'Établissement non renseigné'} · {candidate.studyLevel || 'Niveau non renseigné'}</p>
                  <span className={`company-status ${candidate.status?.toLowerCase()}`}>{statusLabels[candidate.status] || candidate.status}</span>
                </div>
                <div className="candidate-profile-main-score">{candidate.aiScore == null ? '—' : candidate.aiScore}<small>/100 · Score IA</small></div>
              </section>

              <div className="candidate-profile-grid">
                <section className="company-dashboard-panel candidate-profile-card">
                  <div className="company-panel-heading"><div><h2>Informations du candidat</h2><p>Informations fournies avec la candidature</p></div></div>
                  <dl className="candidate-profile-facts">
                    <div><dt>Adresse e-mail</dt><dd><a href={`mailto:${candidate.studentEmail}`}>{candidate.studentEmail || 'Non renseignée'}</a></dd></div>
                    <div><dt>Établissement</dt><dd>{candidate.university || 'Non renseigné'}</dd></div>
                    <div><dt>Niveau d’études</dt><dd>{candidate.studyLevel || 'Non renseigné'}</dd></div>
                    <div><dt>Offre concernée</dt><dd>{offer.title}</dd></div>
                    <div><dt>Date de candidature</dt><dd>{candidate.createdAt ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(candidate.createdAt)) : 'Non renseignée'}</dd></div>
                  </dl>
                  {candidate.coverLetter && <div className="candidate-profile-letter"><h3>Lettre de motivation</h3><p>{candidate.coverLetter}</p></div>}
                </section>

                <section className="company-dashboard-panel candidate-profile-card">
                  <div className="company-panel-heading"><div><h2>Analyse de candidature</h2><p>Une aide indicative, jamais une décision automatique</p></div></div>
                  {candidate.aiScore == null ? <div className="company-dashboard-empty">Ce CV n’a pas encore été analysé. <Link to={`/entreprise/laboratoire?offerId=${offer.id}&applicationId=${candidate.id}`}>Lancer l’analyse IA</Link></div> : (
                    <>
                      <div className="candidate-profile-score-breakdown">
                        <div><span>Score global</span><strong>{candidate.aiScore}/100</strong></div>
                        <div><span>Compétences</span><strong>{candidate.aiScoreSkills ?? '—'}/60</strong></div>
                        <div><span>Expériences</span><strong>{candidate.aiScoreExperience ?? '—'}/25</strong></div>
                        <div><span>Projets</span><strong>{candidate.aiScoreProjects ?? '—'}/10</strong></div>
                        <div><span>Formation</span><strong>{candidate.aiScoreEducation ?? '—'}/5</strong></div>
                      </div>
                      {candidate.commonSkills?.length > 0 && <p><strong>Compétences repérées :</strong> {candidate.commonSkills.join(', ')}</p>}
                      {candidate.missingSkills?.length > 0 && <p><strong>Compétences non repérées :</strong> {candidate.missingSkills.join(', ')}</p>}
                      {candidate.analysisRubricName && <small className="candidate-profile-rubric">Grille : {candidate.analysisRubricName} · version {candidate.analysisRubricVersion}</small>}
                      {candidate.analysisDetails?.length > 0 && <details className="candidate-analysis-details"><summary>Voir le détail du calcul</summary>
                        <ul className="analysis-criteria-list">{candidate.analysisDetails.map((criterion) => <li key={`${criterion.category}-${criterion.name}`}>
                          <span><b>{criterion.name}</b> · {criterion.awardedPoints}/{criterion.maxPoints} pts</span>
                          <small>Éléments repérés : {criterion.evidence?.length ? criterion.evidence.join(', ') : 'aucun'}</small>
                          <small>{criterion.explanation}</small>
                        </li>)}</ul>
                      </details>}
                    </>
                  )}
                  <Link className="candidate-profile-lab-link" to={`/entreprise/laboratoire?offerId=${offer.id}&applicationId=${candidate.id}`}><Sparkles size={17} /> {candidate.aiScore == null ? 'Analyser ce CV' : 'Ouvrir le laboratoire IA'}</Link>
                </section>

                <section className="company-dashboard-panel candidate-profile-card candidate-profile-cv">
                  <div className="company-panel-heading"><div><h2>CV du candidat</h2><p>{candidate.cvFileName || 'Document PDF'}</p></div>{candidate.cvId && <a href={getApplicationCvUrl(candidate.id)} target="_blank" rel="noreferrer"><FileText size={17} /> Ouvrir le PDF</a>}</div>
                  {candidate.cvId ? <iframe className="candidate-profile-pdf" src={getApplicationCvUrl(candidate.id)} title={`CV de ${candidate.studentName}`} /> : <div className="company-dashboard-empty">Aucun CV PDF n’est associé à cette candidature.</div>}
                  {candidate.cvId && <div className="cv-review-controls">
                    <p>Vérification manuelle : <strong>{candidate.cvReviewStatus === 'INAPPROPRIATE' ? 'Contenu inapproprié' : candidate.cvReviewStatus === 'APPROPRIATE' ? 'Contenu vérifié' : 'À examiner'}</strong></p>
                    <label className="candidate-decision-field">Motif à transmettre si le CV est inapproprié
                      <textarea value={cvMessage} onChange={(event) => setCvMessage(event.target.value)} maxLength={2000} placeholder="Décrivez brièvement le problème constaté." />
                    </label>
                    <div className="candidate-review-actions">
                      <button type="button" onClick={async () => {
                        setSaving(true); setError(''); setNotice('')
                        try {
                          const updated = await setApplicationCvReview(candidate.id, { companyId: profile.userId, status: 'APPROPRIATE', message: '' })
                          setCandidate(updated); setCvMessage(''); setNotice('CV marqué comme vérifié.')
                        } catch (requestError) { setError(requestError.message) } finally { setSaving(false) }
                      }} disabled={saving}><Check size={16} /> Marquer comme vérifié</button>
                      <button type="button" className="disable-button" onClick={async () => {
                        if (!cvMessage.trim()) { setError('Indiquez le motif du signalement.'); return }
                        setSaving(true); setError(''); setNotice('')
                        try {
                          const updated = await setApplicationCvReview(candidate.id, { companyId: profile.userId, status: 'INAPPROPRIATE', message: cvMessage })
                          setCandidate(updated); setNotice('Contenu inapproprié signalé. L’étudiant verra le motif dans ses notifications.')
                        } catch (requestError) { setError(requestError.message) } finally { setSaving(false) }
                      }} disabled={saving}><AlertTriangle size={16} /> Signaler comme inapproprié</button>
                    </div>
                  </div>}
                </section>

                <section className="company-dashboard-panel candidate-profile-card">
                  <div className="company-panel-heading"><div><h2>Décision et message au candidat</h2><p>Le message est transmis à l’étudiant avec la décision.</p></div></div>
                  {candidate.status === 'REJECTED' && candidate.decisionMessage && <p className="candidate-decision-message"><strong>Motif de refus transmis :</strong> {candidate.decisionMessage}</p>}
                  <label className="candidate-decision-field">Message à envoyer
                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Expliquez les critères à améliorer ou les prochaines étapes…" maxLength={2000} />
                  </label>
                  <div className="candidate-review-actions">
                    <button type="button" onClick={() => decide('SHORTLISTED')} disabled={saving}>{saving ? 'Enregistrement…' : <><Check size={16} /> Présélectionner</>}</button>
                    <button type="button" className="disable-button" onClick={() => decide('REJECTED')} disabled={saving}>{saving ? 'Envoi…' : 'Refuser et envoyer le motif'}</button>
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
