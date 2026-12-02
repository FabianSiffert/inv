import { RefObject, useEffect } from 'react'

export const useDismissable = (
  isOpen: boolean,
  close: () => void,
  wrapperRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null>
) => {
  useEffect(() => {
    if (!isOpen) {
      return
    }
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current != null && !wrapperRef.current.contains(event.target as Node)) {
        close()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key == 'Escape') {
        close()
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, close, wrapperRef, triggerRef])
}
