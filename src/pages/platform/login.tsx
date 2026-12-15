import { useState } from 'react'
import { post } from '../../lib/api'
import { useNavigate } from '../../lib/router'
import { Spinner } from '../../components/ui'

export function PlatformLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await post('/api/platform/auth/login', { email, password })
      navigate('/platform/dashboard')
    } catch (err: any) {
      setError(err?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-surface">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-white p-2.5 shadow-lg border border-black/5 mb-4">
            <img src="/brand/gofox-fox-icon.png" alt="GoFox Platform" className="size-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-ink">GoFox Platform</h1>
          <p className="text-sm text-muted mt-1">Platform Administrator Login</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Email</label>
            <input
              type="email"
              className="gx-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gofox.dev"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Password</label>
            <input
              type="password"
              className="gx-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full gx-btn gx-btn-primary"
          >
            {loading ? <Spinner label="Signing in..." /> : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-sm text-muted hover:text-ink"
          >
            ← Back to tenant login
          </button>
        </div>
      </div>
    </div>
  )
}
