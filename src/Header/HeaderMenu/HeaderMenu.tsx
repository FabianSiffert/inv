import { ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { AdminContext } from '../../util/admin/AdminProvider'
import { AuthContext } from '../../util/auth/AuthProvider'
import { LanguageContext, useStrings } from '../../util/ui/language/LanguageProvider'
import { nextThemePreference, ThemeContext } from '../../util/ui/theme/ThemeProvider'
import { nextTileSize, TileSizeContext } from '../../util/ui/tileSize/TileSizeProvider'
import { PretzelIcon, TeacupIcon } from '../LanguageToggle/LanguageIcons'
import { EspeonIcon, UmbreonIcon } from '../ThemeToggle/ThemeIcons'
import { GoldenMasterBallIcon, MasterBallIcon, PokeBallIcon, SignOutIcon, TileSizeIcon } from './HeaderMenuIcons'
import styles from './HeaderMenu.module.scss'

export default function HeaderMenu() {
  const { status, user, error, signIn, signOut } = useContext(AuthContext)
  const { themePreference, darkTheme, cycleTheme } = useContext(ThemeContext)
  const { germanNames, toggleLanguage } = useContext(LanguageContext)
  const { tileSize, cycleTileSize } = useContext(TileSizeContext)
  const { isAdmin } = useContext(AdminContext)
  const t = useStrings()
  const [isOpen, setOpen] = useState(error != undefined)
  const [shownAuth, setShownAuth] = useState({ error, status })
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current != null && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key == 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  if (shownAuth.error != error || shownAuth.status != status) {
    setShownAuth({ error, status })
    setOpen(error != undefined)
  }

  const choose = (action: () => void) => {
    action()
    setOpen(false)
  }

  const isSignedIn = status == 'signedIn'
  const label = isSignedIn ? t.menuSignedInAs(user?.email ?? user?.displayName ?? t.account) : t.menu
  const accountIcon = isAdmin ? <GoldenMasterBallIcon /> : <MasterBallIcon />

  return (
    <div className={styles.menu} ref={wrapperRef}>
      <button
        ref={triggerRef}
        type='button'
        className={styles.trigger}
        onClick={() => setOpen((previous) => !previous)}
        aria-label={label}
        title={label}
        aria-expanded={isOpen}
        aria-haspopup='dialog'
      >
        {isSignedIn ? accountIcon : <PokeBallIcon />}
      </button>
      {isOpen && (
        <div className={styles.panel} role='dialog' aria-label={t.menu}>
          <MenuRow
            icon={darkTheme ? <UmbreonIcon /> : <EspeonIcon />}
            onClick={cycleTheme}
            label={t.switchTheme(t.currentTheme(t.themes[themePreference]), t.themes[nextThemePreference(themePreference)])}
          >
            {t.currentTheme(t.themes[themePreference])}
          </MenuRow>
          <MenuRow
            icon={<TileSizeIcon size={tileSize} />}
            onClick={cycleTileSize}
            label={t.switchTileSize(t.currentTileSize(t.tileSizes[tileSize]), t.tileSizes[nextTileSize(tileSize)])}
          >
            {t.currentTileSize(t.tileSizes[tileSize])}
          </MenuRow>
          <MenuRow icon={germanNames ? <TeacupIcon /> : <PretzelIcon />} onClick={() => choose(toggleLanguage)}>
            {t.toggleLanguage}
          </MenuRow>
          <div className={styles.divider} aria-hidden='true' />
          {isSignedIn ? (
            <>
              <div className={styles.account}>
                <span className={styles.rowIcon}>{accountIcon}</span>
                <div className={styles.accountDetails}>
                  <div className={styles.name}>{user?.displayName}</div>
                  <div className={styles.email}>{user?.email}</div>
                  {isAdmin && <span className={styles.adminBadge}>{t.adminMode}</span>}
                </div>
              </div>
              <MenuRow icon={<SignOutIcon />} onClick={() => void signOut()} className={styles.signOut}>
                {t.signOut}
              </MenuRow>
            </>
          ) : (
            <MenuRow icon={<PokeBallIcon />} onClick={() => void signIn()} disabled={status == 'loading'}>
              {status == 'loading' ? t.signingIn : t.signInWithGoogle}
            </MenuRow>
          )}
          {error && (
            <div className={styles.error} role='alert'>
              {t.authErrors[error]}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface MenuRowProps {
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
  className?: string
  label?: string
  children: ReactNode
}

function MenuRow(props: MenuRowProps) {
  return (
    <button
      type='button'
      className={props.className ? `${styles.row} ${props.className}` : styles.row}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.label}
    >
      <span className={styles.rowIcon}>{props.icon}</span>
      <span>{props.children}</span>
    </button>
  )
}
