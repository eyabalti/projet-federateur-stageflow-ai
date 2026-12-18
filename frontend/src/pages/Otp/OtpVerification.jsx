import { useEffect, useState } from 'react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { verifyOtp } from '../../services/auth'

export default function OtpVerification() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()
  const state = location.state || {}
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!state.challengeId) {
      navigate(state.role === 'ADMIN' ? PATHS.ADMIN_LOGIN : state.role === 'COMPANY' ? PATHS.COMPANY_LOGIN : PATHS.STUDENT_LOGIN, { replace: true })
    }
  }, [navigate, state.challengeId, state.role])

  const verify = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await verifyOtp({
        challengeId: state.challengeId,
        code,
      })
      login(
        result.token,
        state.role === 'ADMIN' ? 'Administrateur' : state.role === 'COMPANY' ? 'Entreprise' : 'Étudiant',
        {
          fullName: result.fullName,
          companyName: result.companyName,
          email: result.email,
          userId: result.userId,
          sector: result.sector,
          address: result.address,
          phone: result.phone,
          description: result.description,
          university: result.university,
          studyLevel: result.studyLevel,
          skills: result.skills,
        },
      )
      navigate(
        state.role === 'ADMIN'
          ? PATHS.ADMIN_DASHBOARD
          : state.role === 'COMPANY'
            ? PATHS.COMPANY_DASHBOARD
            : PATHS.STUDENT_DASHBOARD,
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="student-auth-page otp-page">
      <div className="student-auth-back">
        <Link to={state.role === 'ADMIN' ? PATHS.ADMIN_LOGIN : state.role === 'COMPANY' ? PATHS.COMPANY_LOGIN : PATHS.STUDENT_LOGIN}>
          <ArrowLeft size={18} /> Retour à la connexion
        </Link>
      </div>
      <section className="otp-card">
        <span className="otp-icon"><ShieldCheck size={30} /></span>
        <span className="student-auth-eyebrow">DOUBLE AUTHENTIFICATION</span>
        <h1>Vérifiez votre identité</h1>
        <p>
          Entrez le code à 6 chiffres envoyé à votre adresse e-mail pour sécuriser votre espace
          {state.role === 'ADMIN' ? ' administrateur' : state.role === 'COMPANY' ? ' entreprise' : ' étudiant'}.
        </p>
        {state.email && <strong className="otp-email">{state.email}</strong>}
        <form onSubmit={verify}>
          <label htmlFor="otpCode">Code de vérification à 6 chiffres</label>
          <input
            id="otpCode"
            className="otp-input"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
          />
          {error && <p className="otp-error">{error}</p>}
          <button className="student-auth-submit" type="submit" disabled={code.length !== 6 || loading}>
            {loading ? 'Vérification...' : 'Vérifier et accéder à mon espace'}
          </button>
        </form>
      </section>
    </main>
  )
}
