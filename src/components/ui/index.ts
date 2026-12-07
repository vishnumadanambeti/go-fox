/**
 * Central UI component exports for the GoFox CRM application.
 * All components are organized into smaller, focused modules.
 */

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

export { Button, IconButton } from './buttons'
export { FormRow, SearchInput } from './forms'
export { Badge, StatusBadge, Avatar } from './display'
export { Card, CardHeader, PageHeader } from './layout'
export { EmptyState, Skeleton, TableSkeleton, ErrorState, Spinner, ProgressBar, Kpi } from './feedback'
export { Modal, Drawer } from './modals'
export { Tabs, Pagination } from './navigation'
export { Dropdown, MenuItem } from './interaction'
export { Toasts, ConfirmDialog } from './toasts'
