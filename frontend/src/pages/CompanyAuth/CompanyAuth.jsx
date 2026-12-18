import { useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { loginUser, registerUser } from '../../services/auth'

export default function CompanyAuth({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      if (isRegister) {
        const company = await registerUser({
          role: 'COMPANY',
          fullName: form.get('companyManager'),
          companyName: form.get('companyName'),
          email: form.get('email'),
          password: form.get('password'),
          sector: form.get('companySector'),
          phone: form.get('companyPhone'),
        })
        if (!company.approved) {
          navigate(PATHS.COMPANY_LOGIN, {
            state: { approvalPending: true, email: form.get('email') },
            replace: true,
          })
        } else {
          login(company.id, 'Entreprise', {
            fullName: company.fullName,
            companyName: company.companyName,
            email: company.email,
            userId: company.id,
          })
          navigate(PATHS.COMPANY_RUBRIC)
        }
        return
      }
      const result = await loginUser({
        email: form.get('email'),
        password: form.get('password'),
      })
      if (result.role !== 'COMPANY') {
        throw new Error(result.role === 'STUDENT'
          ? 'Ce compte est enregistré comme étudiant. Utilisez le portail étudiant.'
          : 'Ce compte est enregistré comme administrateur. Utilisez le portail administrateur.')
      }
      if (result.otpRequired) {
        navigate(PATHS.OTP, {
          state: {
            challengeId: result.challengeId,
            role: 'COMPANY',
            email: result.email,
            fullName: result.fullName,
          },
        })
      } else {
        login(result.token, 'Entreprise', {
          fullName: result.fullName,
          companyName: result.companyName,
          email: result.email,
          userId: result.userId,
        })
        navigate(PATHS.COMPANY_DASHBOARD)
      }
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <main className="student-auth-page company-auth-page">
      <div className="student-auth-back">
        <Link to={PATHS.HOME}><ArrowLeft size={18} /> Retour à l’accueil</Link>
      </div>

      <section className="student-auth-shell company-auth-shell">
        <aside className="student-auth-visual company-auth-visual">
          <img src="/images/company.jpg" alt="Équipe dans un bureau d’entreprise" />
          <div className="student-auth-overlay" />
          <div className="student-auth-label">
            <span className="student-auth-label-icon"><BriefcaseBusiness size={23} /></span>
            <strong>Votre espace entreprise</strong>
          </div>
          <div className="student-auth-copy">
            <span>LES BELLES ÉQUIPES COMMENCENT ICI</span>
            <h1>Votre prochain talent est déjà en chemin.</h1>
            <p>Les compétences se découvrent. Les relations se construisent. Nous vous aidons à faire le lien.</p>
            <ul>
              <li><span>✓</span> Centralisez vos offres et candidatures</li>
              <li><span>✓</span> Comparez les profils en toute transparence</li>
              <li><span>✓</span> Gardez la main sur chaque décision</li>
            </ul>
          </div>
        </aside>

        <div className="student-auth-form-panel">
          <div className="student-auth-form">
            <div className="student-auth-eyebrow company-auth-eyebrow">
              <BriefcaseBusiness size={16} /> PORTAIL ENTREPRISE
            </div>
            <h2>{isRegister ? 'Faites grandir votre équipe.' : 'Heureux de vous revoir.'}</h2>
            <p className="student-auth-subtitle">
              {isRegister
                ? 'Créez votre profil et découvrez votre espace dédié.'
                : 'Connectez-vous à votre espace entreprise.'}
            </p>
            {error && <p className="auth-login-error" role="alert">{error}</p>}
            {!isRegister && location.state?.approvalPending && (
              <p className="auth-login-error" role="status">
                Votre compte entreprise est créé, mais vous devez attendre l’approbation de l’administrateur avant d’accéder à votre espace.
              </p>
            )}

            <form onSubmit={submit}>
              {isRegister && (
                <>
                  <div className="student-auth-row">
                    <div>
                      <label htmlFor="companyManager">Nom du responsable</label>
                      <input id="companyManager" name="companyManager" required />
                    </div>
                    <div>
                      <label htmlFor="companyName">Nom de l’entreprise</label>
                      <input id="companyName" name="companyName" required />
                    </div>
                  </div>
                  <div className="student-auth-row">
                    <div>
                      <label htmlFor="companySector">Secteur d’activité</label>
                      <input id="companySector" name="companySector" required />
                    </div>
                    <div>
                      <label htmlFor="companyPhone">Téléphone professionnel</label>
                      <input id="companyPhone" name="companyPhone" type="tel" required />
                    </div>
                  </div>
                  <label htmlFor="companyEmailRegister">Adresse e-mail professionnelle</label>
                  <input id="companyEmailRegister" name="email" type="email" required />
                </>
              )}

              {!isRegister && (
                <>
                  <label htmlFor="companyEmail">Adresse e-mail professionnelle</label>
                  <input id="companyEmail" name="email" type="email" required />
                </>
              )}

              <label htmlFor="companyPassword">Mot de passe</label>
              <div className="student-password-field">
                <input
                  id="companyPassword"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="8 caractères minimum"
                  minLength={8}
                  required
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  {showPassword ? 'Masquer' : 'Afficher'}
                </button>
              </div>

              {isRegister && (
                <>
                  <label htmlFor="companyConfirmPassword">Confirmer le mot de passe</label>
                  <div className="student-password-field">
                    <input
                      id="companyConfirmPassword"
                      name="confirmPassword"
                      type={showConfirmation ? 'text' : 'password'}
                      minLength={8}
                      required
                    />
                    <button type="button" onClick={() => setShowConfirmation((value) => !value)}>
                      {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
                      {showConfirmation ? 'Masquer' : 'Afficher'}
                    </button>
                  </div>
                  <label className="student-checkbox">
                    
                  </label>
                </>
              )}

              {!isRegister && (
                <div className="student-auth-options">
                  <Link to="/mot-de-passe-oublie/entreprise">Mot de passe oublié ?</Link>
                </div>
              )}

              <button className="student-auth-submit" type="submit">
                {isRegister ? 'Créer mon espace entreprise' : 'Accéder à mon espace entreprise'}
                <ArrowRight size={18} />
              </button>
            </form>

            <p className="student-auth-switch">
              {isRegister ? 'Vous avez déjà un compte ?' : 'Pas encore de compte ?'}
              <Link to={isRegister ? PATHS.COMPANY_LOGIN : PATHS.COMPANY_REGISTER}>
                {isRegister ? ' Se connecter' : ' S’inscrire gratuitement'}
              </Link>
            </p>

           

           
          </div>
        </div>
      </section>
    </main>
  )
}
