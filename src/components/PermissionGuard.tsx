import { type ReactNode } from 'react'
import { useApp, type Permissions } from '../lib/app-context'

/**
 * Permission guard component that conditionally renders children based on user permissions.
 */
export function PermissionGuard({
  require,
  children,
  fallback = null,
}: {
  require: keyof Permissions
  children: ReactNode
  fallback?: ReactNode
}) {
  const { meta } = useApp()
  const hasPermission = meta?.permissions[require]

  if (!hasPermission) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

/**
 * Permission guard that requires any of the specified permissions.
 */
export function PermissionGuardAny({
  require,
  children,
  fallback = null,
}: {
  require: (keyof Permissions)[]
  children: ReactNode
  fallback?: ReactNode
}) {
  const { meta } = useApp()
  const hasPermission = require.some((perm) => meta?.permissions[perm])

  if (!hasPermission) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

/**
 * Permission guard that requires all of the specified permissions.
 */
export function PermissionGuardAll({
  require,
  children,
  fallback = null,
}: {
  require: (keyof Permissions)[]
  children: ReactNode
  fallback?: ReactNode
}) {
  const { meta } = useApp()
  const hasPermission = require.every((perm) => meta?.permissions[perm])

  if (!hasPermission) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
