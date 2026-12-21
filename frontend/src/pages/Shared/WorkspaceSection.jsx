import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Check, FileText, LayoutDashboard, Search, Settings, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { listCompanyOffers, listOfferApplications, setApplicationDecision } from '../../services/workspace'
import WorkspaceNotificationBell from '../../components/WorkspaceNotificationBell'

const TITLES = {
  laboratory: ['Laboratoire IA', 'Analysez les profils avec votre outil IA.'],
  ranking: ['Classement intelligent', 'Les profils les plus pertinents pour vos offres.'],
  comparison: ['Comparaison', 'Comparez les candidats retenus pour vos offres.'],
  selected: ['Candidats sélectionnés', 'Retrouvez les profils présélectionnés par vos offres.'],
  profile: ['Profil entreprise', 'Gérez les informations de votre entreprise.'],
  studentProfile: ['Mon profil', 'Complétez les informations de votre profil étudiant.'],
  applications: ['Candidatures', 'Consultez les candidatures reçues pour vos offres.'],
  adminOffers: ['Toutes les offres', 'Consultez et gérez les offres publiées sur la plateforme.'],
}

const statusLabels = {
  SUBMITTED: 'Envoyée',
  UNDER_REVIEW: 'En cours d’étude',
  SHORTLISTED: 'Présélectionnée',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

export default function WorkspaceSection({ section, role = 'company' }) {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [offers, setOffers] = useState([])
  const [candidates, setCandidates] = useState([])
  const [search, setSearch] = useState('')
  const [offerFilter, setOfferFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortOrder, setSortOrder] = useState('score')
  const [compareIds, setCompareIds] = useState([])
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [title, subtitle] = TITLES[section] || ['Page', 'Contenu de la plateforme.']
  const isStudent = role === 'student'
  const isAdmin = role === 'admin'
  const isCompanyCandidatesPage = !isStudent && !isAdmin && ['ranking', 'comparison', 'selected'].includes(section)
  const displayName = isStudent
    ? profile?.fullName || 'Étudiant'
    : isAdmin
      ? profile?.fullName || 'Administrateur'
      : profile?.companyName || 'Entreprise'
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    if (!isCompanyCandidatesPage) return undefined
    if (!profile?.userId) {
      setError('Identifiant entreprise manquant. Reconnectez-vous pour charger les candidatures.')
      return undefined
    }
    let active = true
    setLoading(true)
    listCompanyOffers(profile.userId)
      .then(async (companyOffers) => {
        const groups = await Promise.all(companyOffers.map((offer) => listOfferApplications(offer.id)))
        if (!active) return
        setOffers(companyOffers)
        setCandidates(groups.flatMap((applications, index) => applications.map((application) => ({
          ...application,
          offerTitle: application.offerTitle || companyOffers[index].title,
          offerId: application.offerId || companyOffers[index].id,
        }))))
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [isCompanyCandidatesPage, profile?.userId])

  const disconnect = () => {
    logout()
    navigate(isStudent ? PATHS.STUDENT_LOGIN : isAdmin ? PATHS.ADMIN_LOGIN : PATHS.COMPANY_LOGIN, { replace: true })
  }

  const visibleCandidates = useMemo(() => {
    let result = candidates.filter((candidate) => {
      const matchesSearch = `${candidate.studentName || ''} ${candidate.university || ''} ${candidate.offerTitle || ''}`
        .toLowerCase().includes(search.toLowerCase())
      return matchesSearch
        && (offerFilter === 'all' || candidate.offerId === offerFilter)
        && (statusFilter === 'all' || candidate.status === statusFilter)
        && (section !== 'selected' || ['SHORTLISTED', 'ACCEPTED'].includes(candidate.status))
    })
    result = result.slice().sort((a, b) => sortOrder === 'name'
      ? (a.studentName || '').localeCompare(b.studentName || '', 'fr')
      : (b.aiScore ?? -1) - (a.aiScore ?? -1))
    return result
  }, [candidates, offerFilter, search, section, sortOrder, statusFilter])

  const toggleComparison = (candidateId) => {
    setCompareIds((current) => current.includes(candidateId)
      ? current.filter((id) => id !== candidateId)
      : current.length < 3 ? [...current, candidateId] : current)
  }

  const shortlist = async (candidate) => {
    setSavingId(candidate.id)
    setError('')
    try {
      const updated = await setApplicationDecision(candidate.id, {
        companyId: profile.userId,
        status: 'SHORTLISTED',
        message: '',
      })
      setCandidates((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingId('')
    }
  }

  const companyNav = (
    <>
      <Link to={PATHS.COMPANY_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
      <Link to="/entreprise/offres"><BriefcaseBusiness size={19} /> Gestion des offres</Link>
      <Link to={PATHS.COMPANY_RUBRIC}><Settings size={19} /> Grille d’évaluation</Link>
      <Link to="/entreprise/laboratoire"><Sparkles size={19} /> Laboratoire IA</Link>
      <Link to="/entreprise/candidatures"><Users size={19} /> Candidatures</Link>
      <Link className={section === 'ranking' ? 'active' : ''} to="/entreprise/classement"><Sparkles size={19} /> Classement intelligent</Link>
      <Link className={section === 'comparison' ? 'active' : ''} to="/entreprise/comparaison"><LayoutDashboard size={19} /> Comparaison</Link>
      <Link className={section === 'selected' ? 'active' : ''} to="/entreprise/candidats-selectionnes"><Users size={19} /> Candidats sélectionnés</Link>
      <Link to="/entreprise/profil"><Settings size={19} /> Profil entreprise</Link>
    </>
  )

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to={isStudent ? PATHS.STUDENT_DASHBOARD : isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.COMPANY_DASHBOARD}>
          <span className="dashboard-logo">✦</span><strong>StageFlow <b>AI</b></strong>
        </Link>
        <div className="dashboard-profile"><span>{initials}</span><div><strong>{displayName}</strong><small>{isStudent ? 'Espace étudiant' : isAdmin ? 'Espace administrateur' : 'Espace entreprise'}</small></div></div>
        <nav>
          <span className="dashboard-nav-label">ESPACE DE TRAVAIL</span>
          {isAdmin ? (
            <>
              <Link to={PATHS.ADMIN_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
              <Link to="/admin/utilisateurs"><Users size={19} /> Utilisateurs</Link>
              <Link to="/admin/entreprises"><BriefcaseBusiness size={19} /> Entreprises</Link>
              <Link className={section === 'adminOffers' ? 'active' : ''} to="/admin/offres"><FileText size={19} /> Toutes les offres</Link>
            </>
          ) : isStudent ? (
            <>
              <Link to={PATHS.STUDENT_DASHBOARD}><LayoutDashboard size={19} /> Tableau de bord</Link>
              <Link to="/etudiant/offres"><BriefcaseBusiness size={19} /> Offres de stage</Link>
              <Link className={section === 'applications' ? 'active' : ''} to="/etudiant/candidatures"><FileText size={19} /> Mes candidatures</Link>
              <Link className={section === 'studentProfile' ? 'active' : ''} to="/etudiant/profil"><Users size={19} /> Mon profil</Link>
            </>
          ) : companyNav}
        </nav>
        <button className="dashboard-logout" type="button" onClick={disconnect}>Déconnexion</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span><Link to={isStudent ? PATHS.STUDENT_DASHBOARD : isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.COMPANY_DASHBOARD}>{isStudent ? 'Espace étudiant' : isAdmin ? 'Espace administrateur' : 'Espace entreprise'}</Link> &nbsp;›&nbsp; <strong>{title}</strong></span>
          <div className="dashboard-topbar-actions">
            {!isStudent && !isAdmin && <WorkspaceNotificationBell role="company" />}
            <span className="dashboard-avatar">{initials}</span>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div><span>STAGEFLOW AI · ESPACE DE TRAVAIL</span><h1>{title}</h1><p>{subtitle}</p></div>
            {isCompanyCandidatesPage && <Link className="dashboard-date publish-button" to="/entreprise/offres/ajouter">＋ Publier une offre</Link>}
          </div>

          {isCompanyCandidatesPage ? (
            <>
              <div className="company-ai-notice"><Sparkles size={19} /><span>Les scores IA sont indicatifs. La décision finale appartient toujours au recruteur.</span></div>
              {error && <p className="auth-login-error" role="alert">{error}</p>}
              <section className="company-candidate-browser">
                <div className="company-browser-filters">
                  <label className="company-browser-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Un candidat, une compétence…" /></label>
                  <select aria-label="Filtrer par offre" value={offerFilter} onChange={(event) => setOfferFilter(event.target.value)}>
                    <option value="all">Toutes les offres</option>
                    {offers.map((offer) => <option value={offer.id} key={offer.id}>{offer.title}</option>)}
                  </select>
                  <select aria-label="Filtrer par statut" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="all">Tous les statuts</option>
                    {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                  </select>
                  <select aria-label="Trier les candidats" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                    <option value="score">Score décroissant</option>
                    <option value="name">Nom du candidat</option>
                  </select>
                </div>

                {section === 'ranking' ? (
                  <div className="company-ranking-list">
                    {visibleCandidates.map((candidate, index) => (
                      <article className="company-ranking-row" key={candidate.id}>
                        <span className="company-ranking-position">{String(index + 1).padStart(2, '0')}</span>
                        <span className="company-talent-avatar">{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                        <div className="company-ranking-info"><strong>{candidate.studentName}</strong><span>{candidate.offerTitle}</span><small>{candidate.commonSkills?.length ? candidate.commonSkills.join(' · ') : candidate.university || 'Compétences non encore analysées'}</small></div>
                        <span className="company-score">{candidate.aiScore == null ? '—' : `${candidate.aiScore} /100`}</span>
                        <span className={`company-status ${candidate.status?.toLowerCase()}`}>{statusLabels[candidate.status] || candidate.status}</span>
                        {candidate.status !== 'SHORTLISTED' && candidate.status !== 'ACCEPTED'
                          ? <button className="company-secondary-button" type="button" onClick={() => shortlist(candidate)} disabled={savingId === candidate.id}>{savingId === candidate.id ? 'Enregistrement…' : 'Présélectionner'}</button>
                          : <span className="company-selected-label"><Check size={16} /> Sélectionné</span>}
                        <Link className="company-profile-link" to={`/entreprise/candidats/${candidate.id}`}>Voir le profil</Link>
                      </article>
                    ))}
                    {!loading && visibleCandidates.length === 0 && <div className="company-dashboard-empty">Aucun profil ne correspond à ces filtres.</div>}
                  </div>
                ) : section === 'comparison' ? (
                  <>
                    <div className="company-compare-picker">
                      {visibleCandidates.map((candidate) => <button type="button" key={candidate.id} className={compareIds.includes(candidate.id) ? 'selected' : ''} onClick={() => toggleComparison(candidate.id)} disabled={!compareIds.includes(candidate.id) && compareIds.length >= 3}>
                        {compareIds.includes(candidate.id) ? '✓ ' : '+ '}{candidate.studentName}
                      </button>)}
                    </div>
                    {compareIds.length ? <div className="company-comparison-grid">
                      {compareIds.map((id) => {
                        const candidate = candidates.find((item) => item.id === id)
                        if (!candidate) return null
                        return <article className="company-comparison-card" key={candidate.id}>
                          <span className="company-talent-avatar">{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                          <h2>{candidate.studentName}</h2><p>{candidate.offerTitle}</p>
                          <strong className="company-comparison-score">{candidate.aiScore == null ? '—' : `${candidate.aiScore}/100`}</strong>
                          <hr />
                          <h3>Compétences</h3><p>{candidate.commonSkills?.length ? candidate.commonSkills.join(', ') : 'Analysez ce CV pour afficher les compétences.'}</p>
                          <div className="company-comparison-metric"><span>Compétences techniques</span><b>{candidate.aiScoreSkills ?? '—'} / 60</b></div>
                          <div className="company-comparison-metric"><span>Expériences pertinentes</span><b>{candidate.aiScoreExperience ?? '—'} / 25</b></div>
                          <div className="company-comparison-metric"><span>Projets réalisés</span><b>{candidate.aiScoreProjects ?? '—'} / 10</b></div>
                          <div className="company-comparison-metric"><span>Formation</span><b>{candidate.aiScoreEducation ?? '—'} / 5</b></div>
                          <Link to={`/entreprise/candidats/${candidate.id}`}>Voir le profil complet <ArrowRight size={16} /></Link>
                        </article>
                      })}
                    </div> : <div className="company-dashboard-empty">Sélectionnez jusqu’à trois candidats pour les comparer.</div>}
                  </>
                ) : (
                  <div className="company-table-scroll">
                    <table className="company-applications-table">
                      <thead><tr><th>Candidat</th><th>Offre de stage</th><th>Score IA</th><th>Statut</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                      <tbody>{visibleCandidates.map((candidate) => (
                        <tr key={candidate.id}>
                          <td><span className="company-table-candidate"><i>{candidate.studentName?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</i><span><strong>{candidate.studentName}</strong><small>{candidate.university || candidate.studyLevel || 'Établissement non renseigné'}</small></span></span></td>
                          <td>{candidate.offerTitle}</td>
                          <td><span className="company-score">{candidate.aiScore == null ? '—' : `${candidate.aiScore} /100`}</span></td>
                          <td><span className={`company-status ${candidate.status?.toLowerCase()}`}>{statusLabels[candidate.status] || candidate.status}</span></td>
                          <td><Link aria-label={`Consulter le profil de ${candidate.studentName}`} to={`/entreprise/candidats/${candidate.id}`}><ArrowRight size={18} /></Link></td>
                        </tr>
                      ))}</tbody>
                    </table>
                    {!loading && visibleCandidates.length === 0 && <div className="company-dashboard-empty">Aucun candidat sélectionné ne correspond à ces filtres.</div>}
                  </div>
                )}
              </section>
              {loading && <div className="admin-empty">Chargement des candidatures…</div>}
            </>
          ) : (
            <article className="dashboard-banner">
              <span>✦ STAGEFLOW AI</span><h2>{title}</h2><p>{subtitle}</p>
              {isStudent && <Link to="/etudiant/offres">Voir les offres <ArrowRight size={18} /></Link>}
              {isAdmin && <Link to="/admin/utilisateurs">Gérer les utilisateurs <ArrowRight size={18} /></Link>}
              {!isStudent && !isAdmin && <Link to="/entreprise/offres">Gérer les offres <ArrowRight size={18} /></Link>}
            </article>
          )}
        </div>
      </section>
    </main>
  )
}
