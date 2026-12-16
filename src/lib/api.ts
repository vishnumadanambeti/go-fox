export type Row = Record<string, any>

export class ApiError extends Error {
  code: string
  status: number
  fields?: Record<string, string>

  constructor(message: string, code: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fields = fields
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

const inflightGets = new Map<string, Promise<any>>()
const getCache = new Map<string, { ts: number; data: any }>()
const GET_CACHE_TTL_MS = 2500

export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    getCache.clear()
    return
  }
  for (const key of getCache.keys()) {
    if (key.startsWith(prefix)) getCache.delete(key)
  }
}

export async function api<T = any>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? 'GET'
  if (method !== 'GET') {
    // Any mutation invalidates short-lived GET cache to guarantee fresh reads
    getCache.clear()
  } else if (!options.signal) {
    const cached = getCache.get(path)
    if (cached && Date.now() - cached.ts < GET_CACHE_TTL_MS) {
      return cached.data as T
    }
    const inflight = inflightGets.get(path)
    if (inflight) return inflight as Promise<T>
  }

  const run = (async () => {
    const init: RequestInit = {
      method,
      credentials: 'same-origin',
      headers: {},
      signal: options.signal,
    }
    if (options.body !== undefined) {
      init.headers = { 'content-type': 'application/json' }
      init.body = JSON.stringify(options.body)
    }
    const response = await fetch(path, init)
    const contentType = response.headers.get('content-type') ?? ''
    if (!response.ok) {
      let payload: any = null
      if (contentType.includes('application/json')) payload = await response.json().catch(() => null)
      const error = new ApiError(
        (payload as any)?.error?.message ?? `Request failed (${response.status})`,
        (payload as any)?.error?.code ?? 'HTTP_ERROR',
        response.status,
        (payload as any)?.error?.fields,
      )
      if (response.status === 401 && !path.startsWith('/api/auth/login')) {
        window.dispatchEvent(new CustomEvent('gofox:unauthorized'))
      }
      throw error
    }
    const data = contentType.includes('application/json') ? await response.json() : await response.text()
    if (method === 'GET') {
      getCache.set(path, { ts: Date.now(), data })
    } else if (typeof window !== 'undefined' && (path.startsWith('/api/resources/') || path.startsWith('/api/support/') || path.startsWith('/api/leads'))) {
      window.dispatchEvent(new CustomEvent('gofox:nav-counts-refresh'))
    }
    return data as T
  })()

  if (method === 'GET' && !options.signal) {
    inflightGets.set(path, run)
    try {
      return await run
    } finally {
      inflightGets.delete(path)
    }
  }
  return run
}

export const get = <T = any>(path: string) => api<T>(path)
export const post = <T = any>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body })
export const put = <T = any>(path: string, body?: unknown) => api<T>(path, { method: 'PUT', body })
export const patch = <T = any>(path: string, body?: unknown) => api<T>(path, { method: 'PATCH', body })
export const del = <T = any>(path: string) => api<T>(path, { method: 'DELETE' })

export function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export async function downloadCsv(entity: string) {
  const response = await fetch(`/api/export/${entity}`, { credentials: 'same-origin' })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new ApiError((payload as any)?.error?.message ?? 'Export failed', (payload as any)?.error?.code ?? 'HTTP_ERROR', response.status)
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${entity}-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
