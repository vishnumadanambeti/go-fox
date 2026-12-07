import { useApp, type Permissions } from '../lib/app-context'

/**
 * Hook for checking user permissions.
 */
export function usePermissions() {
  const { meta } = useApp()
  const permissions = meta?.permissions

  const can = (permission: keyof Permissions) => {
    return Boolean(permissions?.[permission])
  }

  const canAny = (...perms: (keyof Permissions)[]) => {
    return perms.some((p) => can(p))
  }

  const canAll = (...perms: (keyof Permissions)[]) => {
    return perms.every((p) => can(p))
  }

  return {
    can,
    canAny,
    canAll,
    permissions,
  }
}
