import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, Users } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { loginUser, registerUser } from '../../services/auth'

export default function StudentAuth({ mode = 'login' }) {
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
        const student = await registerUser({
          role: 'STUDENT',
          fullName: `${form.get('firstName')} ${form.get('lastName')}`,
          email: form.get('email'),
          password: form.get('password'),
          university: form.get('establishment'),
          studyLevel: form.get('level'),
        })
        if (!student.approved) {
          navigate(PATHS.STUDENT_LOGIN, {
            state: { approvalPending: true, email: form.get('email') },
            replace: true,
          })
        } else {
          login(student.token || 'stageflow-student-demo', 'Étudiant', {
            fullName: student.fullName,
            email: student.email,
            userId: student.id,
            university: student.university,
            studyLevel: student.studyLevel,
            skills: student.skills,
            phone: student.phone,
            address: student.address,
          })
          navigate(PATHS.STUDENT_DASHBOARD)
        }
        return
      }
      const result = await loginUser({
        email: form.get('email'),
        password: form.get('password'),
      })
      if (result.role !== 'STUDENT') {
        throw new Error(result.role === 'COMPANY'
          ? 'Ce compte est enregistré comme entreprise. Utilisez le portail entreprise.'
          : 'Ce compte est enregistré comme administrateur. Utilisez le portail administrateur.')
      }
      if (result.otpRequired) {
        navigate(PATHS.OTP, {
          state: {
            challengeId: result.challengeId,
            role: 'STUDENT',
            email: result.email,
            fullName: result.fullName,
          },
        })
      } else {
        login(result.token, 'Étudiant', {
          fullName: result.fullName,
          email: result.email,
          userId: result.userId,
          university: result.university,
          studyLevel: result.studyLevel,
          skills: result.skills,
          phone: result.phone,
          address: result.address,
        })
        navigate(PATHS.STUDENT_DASHBOARD)
      }
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <main className="student-auth-page">
      <div className="student-auth-back">
        <Link to={PATHS.HOME}><ArrowLeft size={18} /> Retour à l’accueil</Link>
      </div>

      <section className="student-auth-shell">
        <aside className="student-auth-visual">
          <img src="/images/meeting.jpg" alt="Étudiants travaillant dans un espace professionnel" />
          <div className="student-auth-overlay" />
          <div className="student-auth-label">
            <span className="student-auth-label-icon"><Users size={23} /></span>
            <strong>{isRegister ? 'Votre espace étudiant' : 'Votre espace étudiant'}</strong>
          </div>
          <div className="student-auth-copy">
            <span>IL EST TEMPS DE CROIRE EN VOUS</span>
            <h1>De l’ambition. Au premier jour.</h1>
            <p>Chaque candidature est une porte ouverte. Trouvez celle qui vous mènera plus loin.</p>
            <ul>
              <li><span>✓</span> Des offres de plusieurs entreprises</li>
              <li><span>✓</span> Un suivi simple de vos candidatures</li>
              <li><span>✓</span> Votre parcours et vos compétences valorisés</li>
            </ul>
          </div>
        </aside>

        <div className="student-auth-form-panel">
          <div className="student-auth-form">
            <div className="student-auth-eyebrow"><Users size={16} /> PORTAIL ÉTUDIANT</div>
            <h2>{isRegister ? 'Votre avenir commence ici.' : 'Heureux de vous revoir.'}</h2>
            <p className="student-auth-subtitle">
              {isRegister ? 'Créez votre profil et découvrez votre espace dédié.' : 'Connectez-vous à votre espace étudiant.'}
            </p>
            {error && <p className="auth-login-error" role="alert">{error}</p>}
            {!isRegister && location.state?.approvalPending && (
              <p className="auth-login-error" role="status">
                Votre compte est créé, mais vous devez attendre l’approbation de l’administrateur avant d’accéder à votre espace.
              </p>
            )}

            <form onSubmit={submit}>
              {isRegister && (
                <>
                  <div className="student-auth-row">
                    <div>
                      <label htmlFor="lastName">Nom</label>
                      <input id="lastName" name="lastName" required />
                    </div>
                    <div>
                      <label htmlFor="firstName">Prénom</label>
                      <input id="firstName" name="firstName" required />
                    </div>
                  </div>
                  <label htmlFor="establishment">Établissement</label>
                  <input id="establishment" name="establishment" required />

                  <fieldset className="student-profile-box">
                    <legend>Votre profil, vos opportunités</legend>
                    <div className="student-auth-row">
                      <div>
                        <label htmlFor="domain">Votre domaine</label>
                        <select id="domain" name="domain" defaultValue="Développement">
                          <option>Développement</option>
                          <option>Data</option>
                          <option>Cybersécurité</option>
                          <option>Réseaux</option>
                          <option>Marketing digital</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="level">Votre niveau d’études</label>
                        <select id="level" name="level" defaultValue="Bac +5">
                          <option>Bac +3</option>
                          <option>Bac +4</option>
                          <option>Bac +5</option>
                        </select>
                      </div>
                    </div>
                    <div className="student-auth-row">
                      <div>
                        <label htmlFor="internshipType">Type de stage recherché</label>
                        <select id="internshipType" name="internshipType" defaultValue="PFE">
                          <option>PFE</option>
                          <option>Stage d’été</option>
                           <option>Stage d’initiation</option>
                             <option>Stage de perfectionnement</option>
                          <option>Alternance</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="city">Ville souhaitée</label>
                        <input id="city" name="city" placeholder="Tunis" />
                      </div>
                    </div>
                    <p>Seules les offres correspondant à ces critères apparaîtront dans votre espace.</p>
                  </fieldset>
                </>
              )}

              <label htmlFor="studentEmail">Adresse e-mail</label>
              <input id="studentEmail" name="email" type="email" required />

              <label htmlFor="studentPassword">Mot de passe</label>
              <div className="student-password-field">
                <input
                  id="studentPassword"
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
                  <label htmlFor="confirmPassword">Confirmer le mot de passe</label>
                  <div className="student-password-field">
                    <input
                      id="confirmPassword"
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
             
                </>
              )}

              {!isRegister && (
                <div className="student-auth-options">
             
                  <Link to="/mot-de-passe-oublie/etudiant">Mot de passe oublié ?</Link>
                </div>
              )}

              <button className="student-auth-submit" type="submit">
                {isRegister ? 'Créer mon compte étudiant' : 'Accéder à mon espace étudiant'}
                <ArrowRight size={18} />
              </button>
            </form>

            <p className="student-auth-switch">
              {isRegister ? 'Vous avez déjà un compte ?' : 'Pas encore de compte ?'}
              <Link to={isRegister ? PATHS.STUDENT_LOGIN : PATHS.STUDENT_REGISTER}>
                {isRegister ? ' Se connecter' : ' S’inscrire gratuitement'}
              </Link>
            </p>

        

           
          </div>
        </div>
      </section>
    </main>
  )
}
