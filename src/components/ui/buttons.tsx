import type { ReactNode } from 'react'
import { cx } from './index'

export function Button({
  children,
  variant = 'default',
  size = 'md',
  loading,
  className,
  ...rest
}: {
  children: ReactNode
  variant?: 'default' | 'primary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cx(
        'gx-btn',
        variant === 'primary' && 'gx-btn-primary',
        variant === 'ghost' && 'gx-btn-ghost',
        variant === 'danger' && 'gx-btn-danger',
        size === 'sm' && 'gx-btn-sm',
        className,
      )}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : null}
      {children}
    </button>
  )
}

export function IconButton({
  children,
  label,
  className,
  ...rest
}: { children: ReactNode; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cx('gx-icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}

import { Loader2 } from 'lucide-react'
