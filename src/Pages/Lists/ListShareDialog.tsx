import { useContext, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CopyButton } from '../../Components/CopyButton/CopyButton'
import styles from '../../Components/ShareFavoritesDialog/ShareFavoritesDialog.module.scss'
import { listShareLink } from '../../util/shareLinks'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { ShoppingList } from '../../util/ui/lists/ShoppingList'
import { useModalBehaviour } from '../../util/ui/useModalBehaviour'

interface ListShareDialogProps {
  list: ShoppingList
  onDismiss: () => void
}

type SaveState = 'idle' | 'saving' | 'failed'

export default function ListShareDialog({ list, onDismiss }: ListShareDialogProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  useModalBehaviour(containerRef, onDismiss)
  const t = useStrings()
  const { shareList, stopSharingList } = useContext(ListsContext)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [isConfirmingStop, setConfirmingStop] = useState(false)
  const isSaving = saveState == 'saving'
  const link = list.shareToken == undefined ? undefined : listShareLink(list.shareToken)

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

  return createPortal(
    <div className={styles.wrapper} onClick={(event) => event.stopPropagation()}>
      <div className={styles.overlay} onClick={onDismiss} />
      <div className={styles.dialog} ref={containerRef} role='dialog' aria-modal='true' aria-labelledby='list-share-title'>
        <h2 className={styles.headline} id='list-share-title'>
          {link == undefined ? t.shareListTitle : t.listSharedTitle}
        </h2>
        <p className={styles.detail}>{t.shareListBody}</p>
        {link != undefined && (
          <div className={styles.field}>
            <span className={styles.label}>{t.shareLink}</span>
            <div className={styles.linkRow}>
              <input
                className={styles.input}
                type='text'
                value={link}
                readOnly
                aria-label={t.shareLink}
                onFocus={(event) => event.currentTarget.select()}
              />
              <CopyButton variant='share' value={link} label={t.copyListShareLink} />
            </div>
          </div>
        )}
        {saveState == 'failed' && (
          <p className={styles.error} role='alert'>
            {t.listsErrors.saveFailed}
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
                onClick={() =>
                  run(
                    () => stopSharingList(list.id),
                    () => setConfirmingStop(false)
                  )
                }
              >
                {t.stopSharing}
              </button>
            </div>
          </>
        ) : (
          <div className={styles.actions}>
            {link != undefined && (
              <button type='button' className={`${styles.removeButton} ${styles.leading}`} onClick={() => setConfirmingStop(true)}>
                {t.stopSharing}
              </button>
            )}
            <button type='button' className={styles.secondaryButton} onClick={onDismiss}>
              {link == undefined ? t.cancel : t.close}
            </button>
            {link == undefined && (
              <button type='button' className={styles.primaryButton} disabled={isSaving} onClick={() => run(() => shareList(list.id))}>
                {t.createShareLink}
              </button>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
