import { ReactNode, useEffect, useId, useRef, useState } from 'react'
import styles from './InfoHint.module.scss'

interface InfoHintProps {
  label: string
  children: ReactNode
}

export default function InfoHint({ label, children }: InfoHintProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)
  const popoverId = useId()

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key == 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  return (
    <span ref={rootRef} className={isOpen ? `${styles.hint} ${styles.open}` : styles.hint}>
      <button
        type='button'
        className={styles.trigger}
        aria-label={label}
        aria-expanded={isOpen}
        aria-describedby={popoverId}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        ?
      </button>
      <span id={popoverId} role='tooltip' className={styles.popover}>
        {children}
      </span>
    </span>
  )
}
