import { useState, useMemo } from 'react'

/**
 * Pagination hook for managing pagination state.
 */
export function usePagination(options?: {
  defaultPage?: number
  defaultLimit?: number
  total?: number
}) {
  const [page, setPage] = useState(options?.defaultPage ?? 1)
  const [limit, setLimit] = useState(options?.defaultLimit ?? 25)

  const totalPages = useMemo(() => {
    return Math.ceil((options?.total ?? 0) / limit)
  }, [options?.total, limit])

  const canNext = page < totalPages
  const canPrev = page > 1

  const nextPage = () => setPage((p) => Math.min(p + 1, totalPages))
  const prevPage = () => setPage((p) => Math.max(p - 1, 1))

  return {
    page,
    limit,
    setPage,
    setLimit,
    totalPages,
    canNext,
    canPrev,
    nextPage,
    prevPage,
  }
}
