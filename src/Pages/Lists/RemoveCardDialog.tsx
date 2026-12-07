import { useRef } from 'react'
import { createPortal } from 'react-dom'
import styles from '../../Components/MergeFavoritesDialog/MergeFavoritesDialog.module.scss'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { useModalBehaviour } from '../../util/ui/useModalBehaviour'

interface RemoveCardDialogProps {
  cardName: string
  people: string[]
  onConfirm: () => void
  onDismiss: () => void
}

export default function RemoveCardDialog({ cardName, people, onConfirm, onDismiss }: RemoveCardDialogProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  useModalBehaviour(containerRef, onDismiss)
  const t = useStrings()

  return createPortal(
    <div className={styles.wrapper} onClick={(event) => event.stopPropagation()}>
      <div className={styles.overlay} onClick={onDismiss} />
      <div className={styles.dialog} ref={containerRef} role='alertdialog' aria-modal='true' aria-labelledby='remove-card-title'>
        <h2 className={styles.headline} id='remove-card-title'>
          {t.removeCardTitle}
        </h2>
        <p className={styles.detail}>{t.removeCardBody(cardName, people.join(', '))}</p>
        <div className={styles.actions}>
          <button type='button' className={styles.secondaryButton} onClick={onDismiss}>
            {t.cancel}
          </button>
          <button type='button' className={styles.primaryButton} onClick={onConfirm}>
            {t.remove}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
