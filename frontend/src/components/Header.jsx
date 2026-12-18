import { ArrowRight } from 'lucide-react'
import Logo from './Logo'

export default function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Navigation principale">
          <a className="active" href="#accueil">Accueil</a>
          <a href="#espaces">Nos espaces</a>
          <a href="#approche">Notre approche</a>
        </nav>
        <div className="header-actions">
          <a className="login-link" href="#espaces">Se connecter</a>
          <a className="primary-button header-button" href="#espaces">
            Rejoindre StageFlow <ArrowRight size={18} strokeWidth={2} />
          </a>
        </div>
        <button className="menu-button" type="button" aria-label="Ouvrir le menu">Menu</button>
      </div>
    </header>
  )
}
