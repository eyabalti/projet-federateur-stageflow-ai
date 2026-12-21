import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { loginUser } from '../../services/auth'

export default function AdminLogin() {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const result = await loginUser({
        email: form.get('email'),
        password: form.get('password'),
      })
      if (result.role !== 'ADMIN') {
        throw new Error('Ce compte est enregistré comme étudiant ou entreprise. Utilisez le portail correspondant.')
      }
      if (result.otpRequired) {
        navigate(PATHS.OTP, {
          state: {
            challengeId: result.challengeId,
            role: 'ADMIN',
            email: result.email,
            fullName: result.fullName,
          },
        })
      } else {
        login(result.token, 'Administrateur', {
          fullName: result.fullName,
          email: result.email,
        })
        navigate(PATHS.ADMIN_DASHBOARD)
      }
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <main className="student-auth-page forgot-page admin-login-page">
      <section className="student-auth-shell admin-login-shell">
        <aside className="student-auth-visual admin-login-visual">
          <img src="/images/admin.jpg" alt="Équipe administrative dans un bureau" />
          <div className="student-auth-overlay" />
          <div className="student-auth-label">
            <span className="student-auth-label-icon"><ShieldCheck size={23} /></span>
            <strong>Votre espace administrateur</strong>
          </div>
          <div className="student-auth-copy">
            <span>PILOTER AVEC CONFIANCE</span>
            <h1>Une vision claire. Une plateforme qui avance.</h1>
            <p>Retrouvez les outils de supervision de StageFlow AI dans un espace dédié.</p>
            <ul>
              <li><span>✓</span> Vue globale des activités</li>
              <li><span>✓</span> Gestion des comptes et entreprises</li>
              <li><span>✓</span> Supervision des publications</li>
            </ul>
          </div>
        </aside>

        <div className="student-auth-form-panel">
          <div className="student-auth-form admin-login-form">
            <div className="student-auth-eyebrow">
              <ShieldCheck size={16} /> PORTAIL ADMINISTRATEUR
            </div>
            <h2>Heureux de vous revoir.</h2>
            <p className="student-auth-subtitle">Connectez-vous à votre espace administrateur.</p>
            {error && <p className="auth-login-error" role="alert">{error}</p>}

            <form onSubmit={submit}>
              <label htmlFor="adminEmail">Adresse e-mail professionnelle</label>
              <input id="adminEmail" name="email" type="email" required />

              <label htmlFor="adminPassword">Mot de passe</label>
              <div className="student-password-field">
                <input
                  id="adminPassword"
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

              <div className="student-auth-options">
              
                <Link to={PATHS.ADMIN_FORGOT_PASSWORD}>Mot de passe oublié ?</Link>
              </div>

              <button className="student-auth-submit" type="submit">
                Accéder à mon espace administrateur <ArrowRight size={18} />
              </button>
            </form>


           
          </div>
        </div>
      </section>
    </main>
  )
}
