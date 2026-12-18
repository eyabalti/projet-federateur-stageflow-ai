import { useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, ShieldCheck, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { resetPassword } from '../../services/auth'
import { PATHS } from '../../routes/paths'

export default function ForgotPassword({ role = 'student' }) {
  const isCompany = role === 'company'
  const isAdmin = role === 'admin'
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (newPassword !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }

    try {
      await resetPassword({ email, newPassword })
      setSent(true)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const loginPath = isAdmin
    ? '/login/administrateur'
    : isCompany
      ? '/login/entreprise'
      : '/login/etudiant'

  return (
    <main className="student-auth-page forgot-page">
      <div className="student-auth-back">
        <Link to={loginPath}><ArrowLeft size={18} /> Retour à la connexion</Link>
      </div>

      <section className="student-auth-shell forgot-shell">
        <aside className="student-auth-visual forgot-visual">
          <img
            src={isAdmin ? '/images/admin.jpg' : isCompany ? '/images/company.jpg' : '/images/meeting.jpg'}
            alt={isAdmin ? 'Équipe administrative' : isCompany ? 'Bureau professionnel' : 'Étudiant dans un espace professionnel'}
          />
          <div className="student-auth-overlay" />
          <div className="student-auth-label">
            <span className="student-auth-label-icon">
              {isAdmin ? <ShieldCheck size={23} /> : isCompany ? <BriefcaseBusiness size={23} /> : <ShieldCheck size={23} />}
            </span>
          </div>
          <div className="student-auth-copy">
            <span>ACCÈS SÉCURISÉ</span>
            <h1>{isAdmin ? 'Retrouvez votre espace administrateur.' : isCompany ? 'Retrouvez votre espace entreprise.' : 'Retrouvez votre espace étudiant.'}</h1>
            <p>
              Indiquez l’adresse associée à votre compte. Le lien de réinitialisation sera réservé
              à votre portail {isAdmin ? 'administrateur' : isCompany ? 'entreprise' : 'étudiant'}.
            </p>
          </div>
        </aside>

        <div className="student-auth-form-panel">
          <div className="student-auth-form forgot-form">
            <div className="student-auth-eyebrow">
              {isAdmin ? <ShieldCheck size={16} /> : isCompany ? <BriefcaseBusiness size={16} /> : <Users size={16} />}
              PORTAIL {isAdmin ? 'ADMINISTRATEUR' : isCompany ? 'ENTREPRISE' : 'ÉTUDIANT'}
            </div>
            <h2>Mot de passe oublié ?</h2>
            <p className="student-auth-subtitle">
              Saisissez votre adresse e-mail et choisissez votre nouveau mot de passe.
            </p>

            <form onSubmit={submit}>
              <label htmlFor="forgotEmail">
                {isCompany ? 'Adresse e-mail professionnelle' : 'Adresse e-mail'}
              </label>
              <input
                id="forgotEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <label htmlFor="newPassword">Nouveau mot de passe</label>
              <input
                id="newPassword"
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
              <label htmlFor="confirmPassword">Confirmer le nouveau mot de passe</label>
              <input
                id="confirmPassword"
                type="password"
                minLength={8}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                required
              />
              <button className="student-auth-submit" type="submit">
                Modifier mon mot de passe <ArrowRight size={18} />
              </button>
            </form>

            {error && <p className="forgot-success">{error}</p>}

            {sent && (
              <>
                <p className="forgot-success">
                  Mot de passe modifié avec succès pour {email}. Vous pouvez maintenant vous reconnecter.
                </p>
                <button
                  type="button"
                  className="student-auth-submit"
                  onClick={() => navigate(loginPath)}
                >
                  Aller à la connexion
                </button>
              </>
            )}

          </div>
        </div>
      </section>
    </main>
  )
}
