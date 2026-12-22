import { useEffect, useMemo, useState } from 'react'
import { BarChart3, BriefcaseBusiness, FileText, LayoutDashboard, LoaderCircle, MapPin, Plus, Settings, Sparkles, Upload, Users } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { analyzeCandidate, analyzeSyntheticCv, analyzeUploadedCv, getApplicationCvUrl, listCompanyAnalyses, listCompanyOffers, listOfferApplications } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const SYNTHETIC_CV_DEMOS = [
  { id: 'cv-yassine-ben-ali', name: 'Yassine Ben Ali', file: 'cv_01_yassine_benali.pdf' },
  { id: 'cv-mariem-jlassi', name: 'Mariem Jlassi', file: 'cv_02_mariem_jlassi.pdf' },
  { id: 'cv-omar-trabelsi', name: 'Omar Trabelsi', file: 'cv_03_omar_trabelsi.pdf' },
  { id: 'cv-ines-mansouri', name: 'Ines Mansouri', file: 'cv_04_ines_mansouri.pdf' },
  { id: 'cv-karim-dridi', name: 'Karim Dridi', file: 'cv_05_karim_dridi.pdf' },
  { id: 'cv-nour-ben-youssef', name: 'Nour Benyoussef', file: 'cv_06_nour_benyoussef.pdf' },
]

export default function CompanyLaboratory() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [offers, setOffers] = useState([])
  const [applicationsByOffer, setApplicationsByOffer] = useState({})
  const [selectedOfferId, setSelectedOfferId] = useState(searchParams.get('offerId') || '')
  const [selectedApplicationId, setSelectedApplicationId] = useState(searchParams.get('applicationId') || '')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')
  const [analysisMode, setAnalysisMode] = useState('application')
  const [selectedDemoId, setSelectedDemoId] = useState(SYNTHETIC_CV_DEMOS[0].id)
  const [uploadedCv, setUploadedCv] = useState(null)
  const [uploadedCvUrl, setUploadedCvUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')

  const selectedOffer = offers.find((offer) => offer.id === selectedOfferId)
  const applications = applicationsByOffer[selectedOfferId] || []
  const selectedApplication = applications.find((application) => application.id === selectedApplicationId)
  const selectedDemo = SYNTHETIC_CV_DEMOS.find((demo) => demo.id === selectedDemoId)
  const initials = (profile?.companyName || 'Entreprise').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const analysisStatus = error ? 'error' : analyzing ? 'loading' : result ? 'success' : 'idle'
  const scoreBand = result?.score >= 85 ? 'high' : result?.score >= 60 ? 'medium' : 'low'
  const scoreBandLabel = scoreBand === 'high' ? 'Correspondance élevée' : scoreBand === 'medium' ? 'Correspondance modérée' : 'Correspondance à examiner'

  useEffect(() => {
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour accéder au laboratoire.')
      setLoading(false)
      setHistoryLoading(false)
      return
    }
    let active = true
    listCompanyOffers(profile.userId)
      .then(async (companyOffers) => {
        const publishedOffers = companyOffers.filter((offer) => offer.status === 'PUBLISHED')
        const entries = await Promise.all(publishedOffers.map(async (offer) => [
          offer.id,
          await listOfferApplications(offer.id),
        ]))
        if (!active) return
        setOffers(publishedOffers)
        setApplicationsByOffer(Object.fromEntries(entries))
        const requestedOffer = searchParams.get('offerId')
        setSelectedOfferId(publishedOffers.some((offer) => offer.id === requestedOffer)
          ? requestedOffer
          : publishedOffers[0]?.id || '')
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [profile?.userId, searchParams])

  useEffect(() => {
    if (!profile?.userId) return
    let active = true
    listCompanyAnalyses(profile.userId)
      .then((analyses) => {
        if (active) setHistory(analyses)
      })
      .catch((requestError) => {
        if (active) setHistoryError(requestError.message)
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })
    return () => { active = false }
  }, [profile?.userId])

  useEffect(() => {
    const requestedApplication = searchParams.get('applicationId')
    setSelectedApplicationId(applications.some((application) => application.id === requestedApplication)
      ? requestedApplication
      : applications[0]?.id || '')
  }, [selectedOfferId, applicationsByOffer, searchParams])

  useEffect(() => {
    setResult(null)
    setError('')
  }, [selectedApplicationId])

  useEffect(() => {
    if (!uploadedCv) {
      setUploadedCvUrl('')
      return undefined
    }
    const url = URL.createObjectURL(uploadedCv)
    setUploadedCvUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [uploadedCv])

  const disconnect = () => {
    logout()
    navigate(PATHS.COMPANY_LOGIN, { replace: true })
  }

  const scoring = useMemo(() => [
    ['Compétences techniques', 60],
    ['Expériences pertinentes', 25],
    ['Projets réalisés', 10],
    ['Formation', 5],
  ], [])

  const runAnalysis = async (event) => {
    event.preventDefault()
    setError('')
    setResult(null)
    if (!selectedOffer) {
      setError('Sélectionnez une offre publiée pour lancer une analyse.')
      return
    }
    if (analysisMode === 'application') {
      if (!selectedApplication) {
        setError('Sélectionnez une candidature existante.')
        return
      }
      if (!selectedApplication.cvId) {
        setError('Cette candidature ne contient pas encore de CV PDF.')
        return
      }
    } else if (analysisMode === 'upload') {
      if (!uploadedCv) {
        setError('Choisissez un CV PDF à analyser.')
        return
      }
    }

    setAnalyzing(true)
    try {
      const analysis = analysisMode === 'application'
        ? await analyzeCandidate(selectedApplication.id, profile.userId)
        : analysisMode === 'demo'
          ? await analyzeSyntheticCv({
              cvId: selectedDemoId,
              offerId: selectedOffer.id,
              requestedBy: profile.userId,
            })
          : await analyzeUploadedCv({
            cv: uploadedCv,
            offerId: selectedOffer.id,
            requestedBy: profile.userId,
          })
      const value = (camelCase, snakeCase) => analysis[camelCase] ?? analysis[snakeCase]
      const saved = {
        id: analysis.id || `demo-${selectedDemoId}`,
        candidateName: value('candidateName', 'candidate_name'),
        offerTitle: value('offerTitle', 'offer_title'),
        score: value('scoreTotal', 'score_total'),
        createdAt: new Date().toISOString(),
        scoreSkills: value('scoreSkills', 'score_competences'),
        scoreExperience: value('scoreExperience', 'score_experiences'),
        scoreProjects: value('scoreProjects', 'score_projets') ?? value('scoreProjects', 'score_projects'),
        scoreEducation: value('scoreEducation', 'score_formation'),
        rubricName: value('rubricName', 'rubric_name'),
        rubricVersion: value('rubricVersion', 'rubric_version'),
        details: (analysis.details || []).map((criterion) => ({
          ...criterion,
          maxPoints: criterion.maxPoints ?? criterion.max_points,
          awardedPoints: criterion.awardedPoints ?? criterion.awarded_points,
        })),
        modelVersion: value('modelVersion', 'model_version'),
        latencyMs: value('latencyMs', 'latency_ms'),
        commonSkills: value('commonSkills', 'competences_presentes') || [],
        missingSkills: value('missingSkills', 'competences_manquantes') || [],
      }
      setResult(saved)
      if (analysisMode !== 'demo') {
        setHistoryError('')
        listCompanyAnalyses(profile.userId)
          .then(setHistory)
          .catch((historyRequestError) => setHistoryError(historyRequestError.message))
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={PATHS.COMPANY_DASHBOARD}><span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong></Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{profile?.companyName || 'Entreprise'}</strong><small>Espace entreprise</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          <Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
          <Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link>
          <Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link>
          <Link className="active" to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link>
          <Link to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link>
          <Link to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
          <Link to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
          <Link to="/entreprise/candidats-selectionnes"><Users size={19} /> Candidats présélectionnés</Link>
          <Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span><Link to={PATHS.COMPANY_DASHBOARD}>Espace entreprise</Link> &nbsp;›&nbsp; <strong>Laboratoire IA</strong></span><WorkspaceNotificationBell role="company" /></header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>STAGEFLOW AI · ESPACE ENTREPRISE</span><h1>Laboratoire IA</h1><p>Analysez un profil par rapport à une offre publiée par votre entreprise.</p></div>
            <Link className="dashboard-date publish-button" to="/entreprise/offres/ajouter"><Plus size={18} /> Publier une offre</Link>
          </div>
          <section className="laboratory-card">
            <div className="laboratory-hero">
              <span className="laboratory-contract"><Sparkles size={16} /> ANALYSE IA · SERVICE STAGEFLOW</span>
              <h2>Laboratoire d’analyse IA</h2>
              <p>Analysez une candidature, importez un CV PDF ou testez un échantillon fictif avec l’une de vos offres publiées. Le résultat est indicatif : la décision finale appartient toujours au recruteur.</p>
              <div className="laboratory-terms">
                <small>{analysisMode === 'demo' ? 'Mode démo' : 'Mode libre'}</small>
                <strong>{analysisMode === 'demo' ? 'CV fictif + offre publiée' : 'Importez un CV PDF'}</strong>
                <span>{analysisMode === 'demo' ? 'Aucun CV réel n’est transmis.' : 'Le fichier importé n’est pas conservé.'}</span>
              </div>
            </div>
            <div className="laboratory-body">
              <div className="laboratory-steps" aria-label="Étapes de l’analyse">
                <span className={analysisStatus === 'idle' ? 'current' : ''}>01 <strong>Prêt</strong></span>
                <span className={analysisStatus === 'loading' ? 'current' : ''}>02 <strong>Analyse</strong></span>
                <span className={analysisStatus === 'success' ? 'current' : ''}>03 <strong>Résultat</strong></span>
                <span className={analysisStatus === 'error' ? 'has-error' : ''}>04 <strong>Erreur</strong></span>
              </div>
              {error && <p className="auth-login-error" role="alert">{error}</p>}
              {analyzing && <div className="laboratory-loading-banner" role="status" aria-live="polite">
                <LoaderCircle size={22} className="laboratory-spinner" />
                <span><strong>Analyse du CV en cours…</strong><small>Le modèle compare le CV aux critères de l’offre. Cette opération peut prendre quelques secondes.</small></span>
              </div>}
              <div className="laboratory-mode-switch" role="group" aria-label="Type de CV à analyser">
                <button type="button" className={analysisMode === 'application' ? 'active' : ''} onClick={() => { setAnalysisMode('application'); setResult(null); setError('') }}>CV d’une candidature</button>
                <button type="button" className={analysisMode === 'upload' ? 'active' : ''} onClick={() => { setAnalysisMode('upload'); setResult(null); setError('') }}>Tester un autre CV</button>
                <button type="button" className={analysisMode === 'demo' ? 'active' : ''} onClick={() => { setAnalysisMode('demo'); setResult(null); setError('') }}>CV fictifs de démo</button>
              </div>
              <form className="laboratory-form" onSubmit={runAnalysis}>
                <div className="laboratory-cv-column">
                  {analysisMode === 'demo' ? (
                    <>
                      <label htmlFor="syntheticCv">CV fictif à tester</label>
                      <select
                        id="syntheticCv"
                        value={selectedDemoId}
                        onChange={(event) => { setSelectedDemoId(event.target.value); setResult(null); setError('') }}
                      >
                        {SYNTHETIC_CV_DEMOS.map((demo) => (
                          <option value={demo.id} key={demo.id}>{demo.name}</option>
                        ))}
                      </select>
                      <p className="laboratory-demo-file"><FileText size={17} /> {selectedDemo?.file}</p>
                      <p className="laboratory-demo-note">Seul ce CV fictif est utilisé. L’analyse prend l’offre publiée sélectionnée à droite et sa grille associée.</p>
                    </>
                  ) : analysisMode === 'application' ? <label>CV du candidat</label> : (
                    <>
                      <label className="laboratory-upload-label" htmlFor="customCv"><Upload size={18} /> Choisir un CV PDF (10 Mo maximum)</label>
                      <input id="customCv" className="laboratory-file-input" type="file" accept="application/pdf,.pdf" onChange={(event) => { setUploadedCv(event.target.files?.[0] || null); setResult(null); setError('') }} />
                    </>
                  )}
                  {analysisMode === 'application' && selectedApplication?.cvId ? (
                    <>
                      <p className="laboratory-cv-name"><FileText size={17} /> {selectedApplication.cvFileName || 'CV du candidat.pdf'}</p>
                      <iframe
                        className="laboratory-cv-preview"
                        src={getApplicationCvUrl(selectedApplication.id)}
                        title={`CV PDF de ${selectedApplication.studentName}`}
                      />
                    </>
                  ) : analysisMode === 'upload' && uploadedCv ? (
                    <>
                      <p className="laboratory-cv-name"><FileText size={17} /> {uploadedCv.name}</p>
                      {uploadedCvUrl && <iframe className="laboratory-cv-preview" src={uploadedCvUrl} title={`Aperçu de ${uploadedCv.name}`} />}
                    </>
                  ) : analysisMode !== 'demo' ? <div className="laboratory-cv-empty">{analysisMode === 'application' ? 'Aucun CV PDF n’est associé à cette candidature.' : 'Sélectionnez un fichier PDF à analyser.'}</div> : null}
                </div>
                <div className="laboratory-reference-column">
                  <label htmlFor="referenceOffer">Offre de référence</label>
                  <select id="referenceOffer" value={selectedOfferId} onChange={(event) => { setSelectedOfferId(event.target.value); setResult(null); setError('') }} disabled={loading || offers.length === 0}>
                    {offers.length === 0 && <option value="">Aucune offre publiée</option>}
                    {offers.map((offer) => <option value={offer.id} key={offer.id}>{offer.title}</option>)}
                  </select>
                  {analysisMode === 'application' && <>
                    <label htmlFor="referenceApplication">Candidature associée</label>
                    <select id="referenceApplication" value={selectedApplicationId} onChange={(event) => setSelectedApplicationId(event.target.value)} disabled={loading || applications.length === 0}>
                      {applications.length === 0 && <option value="">Aucune candidature pour cette offre</option>}
                      {applications.map((application) => <option value={application.id} key={application.id}>{application.studentName}</option>)}
                    </select>
                  </>}
                  {selectedOffer && <div className="laboratory-reference">
                    <strong><MapPin size={16} /> {selectedOffer.location || 'Lieu non renseigné'}</strong>
                    <p>{selectedOffer.description || 'Aucune description disponible.'}</p>
                  </div>}
                  <div className="laboratory-scoring">
                    <strong>GRILLE ENVOYÉE</strong>
                    {scoring.map(([label, points]) => <span key={label}>{label}<b>{points} pts</b></span>)}
                  </div>
                  <button className="laboratory-submit" type="submit" disabled={analyzing || loading || offers.length === 0 || (analysisMode === 'application' && !selectedApplication?.cvId)}>
                    <Sparkles size={18} /> {analyzing ? 'Analyse en cours…' : analysisMode === 'demo' ? 'Analyser ce CV avec cette offre' : 'Lancer l’analyse'}
                  </button>
                  <small className="laboratory-api-note">{analysisMode === 'demo' ? 'Données de CV fictives. En mode Gemini gratuit, le texte de l’offre publiée est aussi transmis à Google.' : analysisMode === 'application' ? 'Le résultat est rattaché à cette candidature.' : 'Le CV est analysé temporairement et supprimé après traitement.'}</small>
                </div>
              </form>
              {result && <section className="laboratory-result" aria-live="polite">
                <div><span>RÉSULTAT DE L’ANALYSE</span><h3>{result.candidateName} · {result.offerTitle}</h3></div>
                <strong className={`laboratory-score-${scoreBand}`}>{result.score}<small>/100</small><span>{scoreBandLabel}</span></strong>
                <div className="laboratory-result-details">
                  <p><b>Compétences communes :</b> {result.commonSkills.length ? result.commonSkills.join(', ') : 'Aucune détectée'}</p>
                  <p><b>Compétences à renforcer :</b> {result.missingSkills.length ? result.missingSkills.join(', ') : 'Aucune détectée'}</p>
                  <p><b>Détail :</b> compétences {result.scoreSkills}/60 · expériences {result.scoreExperience}/25 · projets {result.scoreProjects}/10 · formation {result.scoreEducation}/5</p>
                  <p><b>Grille :</b> {result.rubricName} · version {result.rubricVersion}</p>
                  {result.details.length > 0 && <ul className="analysis-criteria-list">
                    {result.details.map((criterion) => <li key={`${criterion.category}-${criterion.name}`}>
                      <span><b>{criterion.name}</b> · {criterion.awardedPoints}/{criterion.maxPoints} pts</span>
                      <small>Éléments repérés : {criterion.evidence?.length ? criterion.evidence.join(', ') : 'aucun'}</small>
                      <small>{criterion.explanation}</small>
                    </li>)}
                  </ul>}
                  <p><b>Modèle :</b> {result.modelVersion} · <b>Latence :</b> {result.latencyMs} ms</p>
                  <p className="laboratory-disclaimer">Score indicatif : la décision finale appartient au recruteur.</p>
                </div>
              </section>}
            </div>
          </section>
          <section className="laboratory-history">
            <span>HISTORIQUE DES ANALYSES</span>
            <h2>Historique des analyses</h2>
            <p>Les résultats sont enregistrés en base. Les fichiers PDF importés librement restent temporaires.</p>
            {historyError && <p className="auth-login-error" role="alert">{historyError}</p>}
            {historyLoading ? <p role="status">Chargement de l’historique…</p> : null}
            {history.length ? <ul>
              {history.map((item) => <li key={item.id}>
                <BarChart3 size={20} />
                <div><strong>{item.candidateName}</strong><span>{item.offerTitle} · {item.createdAt ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(item.createdAt)) : 'Date inconnue'}</span></div>
                <b>{item.scoreTotal ?? '—'}/100</b>
              </li>)}
            </ul> : !historyLoading && !historyError ? <div className="laboratory-history-empty"><BarChart3 size={30} /><strong>Aucune analyse enregistrée</strong><span>Les résultats de vos analyses apparaîtront ici.</span></div> : null}
          </section>
        </div>
      </section>
    </main>
  )
}
