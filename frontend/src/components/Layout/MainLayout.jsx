import { Outlet } from 'react-router-dom'
import Header from '../Header'
import Footer from '../Footer/Footer'
import styles from './MainLayout.module.css'

export default function MainLayout() {
  return (
    <div className={styles.layoutContainer}>
      <Header />
      <main className={styles.pageOutlet}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
