import { useContext } from 'react'
import { LoadingSpinner } from '../Components/LoadingSpinner/LoadingSpinner'
import styles from './Header.module.scss'
import { HeaderContext } from './HeaderProvider'
import WebNavigation from './Navigation/WebNavigation/WebNavigation'
import Title from './Title/Title'

export default function Header() {
  const { headerItem, isBusy } = useContext(HeaderContext)

  return (
    <div className={styles.header}>
      <div className={styles.headerContent}>
        <div className={styles.title}>
          <Title />
        </div>
        <div className={headerItem == undefined ? `${styles.middleItem} ${styles.middleItemEmpty}` : styles.middleItem}>
          {headerItem}
          <div className={styles.busySlot}>
            <LoadingSpinner isActive={isBusy} />
          </div>
        </div>
        {headerItem == undefined && (
          <div className={`${styles.busySlot} ${styles.busySlotCompact}`}>
            <LoadingSpinner isActive={isBusy} />
          </div>
        )}
        <div className={styles.navigation}>
          <WebNavigation />
        </div>
      </div>
    </div>
  )
}
