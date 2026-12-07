import { FormEvent, useContext, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { favoritesShareLink } from '../../util/shareLinks'
import { shareNameMaxLength, ShareContext } from '../../util/ui/favorites/ShareProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { useModalBehaviour } from '../../util/ui/useModalBehaviour'
import { CopyButton } from '../CopyButton/CopyButton'
import styles from './ShareFavoritesDialog.module.scss'

interface ShareFavoritesDialogProps {
  onDismiss: () => void
}

type SaveState = 'idle' | 'saving' | 'failed'

export default function ShareFavoritesDialog({ onDismiss }: ShareFavoritesDialogProps) {
  const containerRef = useRef<HTMLFormElement>(null)
  useModalBehaviour(containerRef, onDismiss)
  const t = useStrings()
  const { share, startSharing, renameShare, stopSharing } = useContext(ShareContext)
  const [name, setName] = useState(share?.name ?? '')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [isConfirmingStop, setConfirmingStop] = useState(false)
  const nameInputId = useId()

  const trimmedName = name.trim()
  const isSaving = saveState == 'saving'
  const canSave = !isSaving && trimmedName.length > 0 && trimmedName != share?.name

  const run = (action: () => Promise<void>, onDone?: () => void) => {
    setSaveState('saving')
    action().then(
      () => {
        setSaveState('idle')
        onDone?.()
      },
      () => setSaveState('failed')
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) {
      return
    }
    run(() => (share == undefined ? startSharing(trimmedName) : renameShare(trimmedName)))
  }

  return createPortal(
    <div className={styles.wrapper} onClick={(event) => event.stopPropagation()}>
      <div className={styles.overlay} onClick={onDismiss} />
      <form
        className={styles.dialog}
        ref={containerRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby='share-favorites-title'
        onSubmit={submit}
      >
        <h2 className={styles.headline} id='share-favorites-title'>
          {share == undefined ? t.shareFavoritesTitle : t.sharedFavoritesTitle}
        </h2>
        <p className={styles.detail}>{t.shareFavoritesBody}</p>
        {share != undefined && (
          <div className={styles.field}>
            <span className={styles.label}>{t.shareLink}</span>
            <div className={styles.linkRow}>
              <input
                className={styles.input}
                type='text'
                value={favoritesShareLink(share.token)}
                readOnly
                aria-label={t.shareLink}
                onFocus={(event) => event.currentTarget.select()}
              />
              <CopyButton variant='share' value={favoritesShareLink(share.token)} label={t.copyShareLink} />
            </div>
          </div>
        )}
        <div className={styles.field}>
          <label className={styles.label} htmlFor={nameInputId}>
            {t.shareName}
          </label>
          <div className={styles.linkRow}>
            <input
              id={nameInputId}
              className={styles.input}
              type='text'
              placeholder={t.shareNamePlaceholder}
              maxLength={shareNameMaxLength}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus={share == undefined}
            />
            {share != undefined && (
              <button type='submit' className={styles.primaryButton} disabled={!canSave}>
                {t.save}
              </button>
            )}
          </div>
        </div>
        {saveState == 'failed' && (
          <p className={styles.error} role='alert'>
            {t.shareErrors.saveFailed}
          </p>
        )}
        {isConfirmingStop ? (
          <>
            <p className={styles.detail}>{t.stopSharingBody}</p>
            <div className={styles.actions}>
              <button type='button' className={styles.secondaryButton} onClick={() => setConfirmingStop(false)}>
                {t.cancel}
              </button>
              <button
                type='button'
                className={styles.removeButton}
                disabled={isSaving}
                onClick={() => run(stopSharing, () => setConfirmingStop(false))}
              >
                {t.stopSharing}
              </button>
            </div>
          </>
        ) : (
          <div className={styles.actions}>
            {share != undefined && (
              <button type='button' className={`${styles.removeButton} ${styles.leading}`} onClick={() => setConfirmingStop(true)}>
                {t.stopSharing}
              </button>
            )}
            <button type='button' className={styles.secondaryButton} onClick={onDismiss}>
              {share == undefined ? t.cancel : t.close}
            </button>
            {share == undefined && (
              <button type='submit' className={styles.primaryButton} disabled={!canSave}>
                {t.createShareLink}
              </button>
            )}
          </div>
        )}
      </form>
    </div>,
    document.body
  )
}
