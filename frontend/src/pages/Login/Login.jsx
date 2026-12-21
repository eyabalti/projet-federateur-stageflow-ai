import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'

export default function Login({ role = 'Utilisateur' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = (event) => {
    event.preventDefault()
    login('stageflow-demo-token', role)
    navigate(role === 'Administrateur' ? PATHS.ADMIN_DASHBOARD : PATHS.HOME)
  }

  return (
    <section className="login-page">
      <div className="login-card">
        <span className="login-icon"><ShieldCheck size={28} /></span>
        <h1>Connexion {role.toLowerCase()}</h1>
        <p>Accédez à votre espace StageFlow.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Adresse électronique</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Mot de passe</label>
          <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <button className="card-primary login-submit" type="submit">Se connecter <ShieldCheck size={18} /></button>
        </form>
      </div>
    </section>
  )
}
