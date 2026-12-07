import type { ReactNode } from 'react'
import { cx } from './index'

export function Badge({ children, tone = 'default', className }: { children: ReactNode; tone?: 'default' | 'accent' | 'good' | 'warn' | 'danger' | 'info'; className?: string }) {
  return (
    <span
      className={cx(
        'gx-badge',
        className,
        tone === 'accent' && 'gx-badge-accent',
        tone === 'good' && 'gx-badge-good',
        tone === 'warn' && 'gx-badge-warn',
        tone === 'danger' && 'gx-badge-danger',
        tone === 'info' && 'gx-badge-info',
      )}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ value, className }: { value: unknown; className?: string }) {
  const tone = toneForStatus(value)
  return (
    <span
      className={cx(
        'gx-badge',
        tone === 'good' && 'gx-badge-good',
        tone === 'warn' && 'gx-badge-warn',
        tone === 'danger' && 'gx-badge-danger',
        tone === 'info' && 'gx-badge-info',
        className,
      )}
    >
      {titleCase(value) || '—'}
    </span>
  )
}

export function Avatar({ name, hue, size = 28 }: { name: unknown; hue?: number; size?: number }) {
  const color = hue ?? HUES[String(name ?? '').length % HUES.length]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `hsl(${color} 82% 92%)`,
        color: `hsl(${color} 55% 32%)`,
      }}
      title={String(name ?? '')}
    >
      {initials(name)}
    </span>
  )
}

const HUES = [22, 205, 325, 150, 265, 45]

import { toneForStatus, titleCase, initials } from '../../lib/format'
