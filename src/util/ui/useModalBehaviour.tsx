import { RefObject, useEffect, useEffectEvent } from 'react'

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const openModals: RefObject<HTMLElement | null>[] = []
let overflowBeforeModals = ''

export interface ModalArrowKeyHandlers {
  onPrevious?: () => void
  onNext?: () => void
}

export const useModalBehaviour = (
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  arrowKeyHandlers?: ModalArrowKeyHandlers
) => {
  const close = useEffectEvent(() => onClose())
  const showPrevious = useEffectEvent(() => arrowKeyHandlers?.onPrevious?.())
  const showNext = useEffectEvent(() => arrowKeyHandlers?.onNext?.())

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null

    const focusableElements = () => Array.from(containerRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])

    const onKeyDown = (event: KeyboardEvent) => {
      if (openModals[openModals.length - 1] != containerRef) {
        return
      }
      if (event.key == 'Escape') {
        close()
        return
      }
      if (event.key == 'ArrowLeft') {
        showPrevious()
        return
      }
      if (event.key == 'ArrowRight') {
        showNext()
        return
      }
      if (event.key != 'Tab') {
        return
      }
      const elements = focusableElements()
      if (elements.length == 0) {
        event.preventDefault()
        return
      }
      const first = elements[0]
      const last = elements[elements.length - 1]
      const active = document.activeElement
      if (!event.shiftKey && active == last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && active == first) {
        event.preventDefault()
        last.focus()
      } else if (active == null || !containerRef.current?.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }

    if (openModals.length == 0) {
      overflowBeforeModals = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    openModals.push(containerRef)
    document.addEventListener('keydown', onKeyDown)
    focusableElements()[0]?.focus()

    return () => {
      openModals.splice(openModals.indexOf(containerRef), 1)
      document.removeEventListener('keydown', onKeyDown)
      if (openModals.length == 0) {
        document.body.style.overflow = overflowBeforeModals
      }
      previouslyFocused?.focus()
    }
  }, [containerRef])
}
