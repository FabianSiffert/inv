import { ReactNode } from 'react'
import styles from './ProgressRing.module.scss'

interface ProgressRingProps {
  value: number
  max: number
  children?: ReactNode
  className?: string
}

const radius = 15
const circumference = 2 * Math.PI * radius

export function ProgressRing({ value, max, children, className }: ProgressRingProps) {
  const ratio = max <= 0 ? 0 : Math.min(1, value / max)
  const state = ratio >= 1 ? styles.done : ratio > 0 ? styles.partial : styles.open

  return (
    <span className={className == undefined ? `${styles.ring} ${state}` : `${styles.ring} ${state} ${className}`}>
      <svg viewBox='0 0 36 36' aria-hidden='true' focusable='false'>
        <circle className={styles.track} cx='18' cy='18' r={radius} />
        <circle
          className={styles.progress}
          cx='18'
          cy='18'
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
        />
      </svg>
      <span className={styles.content}>{children}</span>
    </span>
  )
}

export function CheckGlyph() {
  return (
    <svg className={styles.check} viewBox='0 0 16 16' aria-hidden='true' focusable='false'>
      <path d='M3 8.5l3.25 3.25L13 5' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}
