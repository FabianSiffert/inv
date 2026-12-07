import { NavLink } from 'react-router-dom'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import styles from './ListTabs.module.scss'

const tabClassName = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)

export default function ListTabs() {
  const t = useStrings()

  return (
    <nav className={styles.tabs}>
      <NavLink to='/inventory' className={tabClassName}>
        {t.favorites}
      </NavLink>
      <NavLink to='/lists' className={tabClassName}>
        {t.lists}
      </NavLink>
    </nav>
  )
}
