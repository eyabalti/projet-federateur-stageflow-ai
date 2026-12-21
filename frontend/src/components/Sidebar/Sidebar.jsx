import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Building2, Users, Settings } from 'lucide-react'
import { PATHS } from '../../routes/paths'
import styles from './Sidebar.module.css'

export default function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <nav>
        <NavLink to={PATHS.ADMIN_DASHBOARD}><LayoutDashboard size={18} /> Tableau de bord</NavLink>
        <a href="#entreprises"><Building2 size={18} /> Entreprises</a>
        <a href="#utilisateurs"><Users size={18} /> Utilisateurs</a>
        <a href="#parametres"><Settings size={18} /> Paramètres</a>
      </nav>
    </aside>
  )
}
