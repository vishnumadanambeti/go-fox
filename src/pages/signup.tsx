import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { useApp } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { Button, BrandCheckbox, FormRow, isValidClientEmail } from '../components/ui'
import { initAnalytics, signInWithGoogle } from '../lib/firebase'

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.8l7.8 6c1.9-5.7 7.2-10.3 13.6-10.3z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.7c-.3 2.1-1.6 5.2-4.7 7.3l7.6 5.9c4.5-4.2 6.9-10.3 6.9-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.2c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.8-6C.9 16.4 0 20.1 0 23.7c0 3.6.9 7.3 2.6 10.5l7.8-6z" />
      <path fill="#34A853" d="M24 47.5c6.2 0 11.5-2 15.3-5.5l-7.6-5.9c-2 1.4-4.7 2.4-7.7 2.4-6.4 0-11.7-4.6-13.6-10.3l-7.8 6C6.5 42.1 14.6 47.5 24 47.5z" />
    </svg>
  )
}

function passwordStrength(password: string): { score: number; label: string } {
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
  return { score, label: labels[Math.min(score, 4)] }
}

export function SignupPage() {
  const { loginWithToken } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ssoBusy, setSsoBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    void initAnalytics()
  }, [])

  const strength = useMemo(() => passwordStrength(password), [password])
  const passwordsMatch = confirm.length === 0 || password === confirm

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!name.trim() || !email.trim() || !company.trim()) {
      setError('Please complete all required fields.')
      return
    }
    if (!isValidClientEmail(email)) {
      setError('Enter a valid work email address (e.g. name@company.com).')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (!terms) {
      setError('You must accept the Terms and Privacy Policy.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), company: company.trim(), password }),
      })
      const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string; user?: unknown }
      if (!response.ok) throw new Error(data?.message ?? data?.error ?? 'Registration failed.')
      setDone(true)
      if (data?.user) {
        // Auto sign-in handled by cookie; reload app state by navigating home.
        window.setTimeout(() => navigate('/', { replace: true }), 1200)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.')
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setSsoBusy(true)
    setError(null)
    try {
      const idToken = await signInWithGoogle()
      const res = await fetch('/api/auth/firebase-register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken, company: company.trim() || undefined }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string }; user?: unknown }
      if (!res.ok) throw new Error(data?.error?.message ?? 'Google sign-up failed.')
      window.location.href = '/app'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-up failed.')
    } finally {
      setSsoBusy(false)
    }
  }

  if (done) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-5">
        <div className="w-full max-w-md rounded-[var(--radius-card)] border border-line bg-surface p-8 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-good-soft text-good">
            <Check size={22} />
          </span>
          <h1 className="mt-4 text-[22px] font-semibold tracking-tight">Workspace created</h1>
          <p className="mt-2 text-[13px] text-muted">
            Your GoFox workspace is ready. Redirecting you to the dashboard…
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-white select-none lg:h-screen lg:overflow-hidden">
      {/* Left Panel: Fox Video (matching Login layout) */}
      <div className="relative hidden h-full w-[52%] xl:w-[53%] lg:flex items-center justify-center overflow-hidden bg-[#FF7A00] border-r border-black/5">
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster="/brand/fox-exact.png"
          className="h-full w-full object-cover object-center motion-reduce:hidden"
          src="/brand/gofox-login-video.mp4"
        />
        <img
          src="/brand/fox-exact.png"
          alt="Foxy Mascot"
          className="hidden h-full w-full object-cover object-center motion-reduce:block"
        />
        <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-1.5 backdrop-blur-md text-[11.5px] font-semibold text-[#17243A] border border-black/5 shadow-md">
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>36 Integrated Modules · Real-time Enterprise CRM</span>
        </div>
      </div>

      {/* Right Panel: Create an Account Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto bg-white px-6 py-8 sm:px-10 lg:h-full lg:w-[48%] xl:w-[47%] lg:px-10 xl:px-14">
        <div className="w-full max-w-[420px]">
          <div className="mb-5 flex items-center justify-center">
            <img src="/brand/gofox-foxy-logo.png" alt="GoFox Foxy" className="h-9 w-auto object-contain" />
          </div>

          <div className="text-center mb-6">
            <h2 className="text-[26px] font-bold tracking-tight text-[#17243A]">Create an account</h2>
            <p className="mt-1 text-[13px] text-[#718096]">Sign up to start your GoFox CRM workspace.</p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void google()}
              disabled={ssoBusy}
              className="flex h-[46px] w-full items-center justify-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#17243A] shadow-2xs transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:opacity-60 cursor-pointer"
            >
              {ssoBusy ? (
                <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
              ) : (
                <GoogleMark />
              )}
              <span>{ssoBusy ? 'Checking with Google…' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setError('LinkedIn SSO requires an OIDC LinkedIn provider configured in Firebase Authentication → Sign-in method.')
              }
              className="flex h-[46px] w-full items-center justify-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#17243A] shadow-2xs transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <rect width="24" height="24" rx="4" fill="#0A66C2" />
                <path fill="#fff" d="M7.5 18H5V9.5h2.5V18zM6.25 8.4a1.45 1.45 0 1 1 0-2.9 1.45 1.45 0 0 1 0 2.9zM19 18h-2.5v-4.3c0-1.05-.02-2.4-1.45-2.4-1.46 0-1.68 1.14-1.68 2.32V18H10.9V9.5h2.4v1.16h.03c.33-.63 1.15-1.3 2.37-1.3 2.53 0 3 1.67 3 3.84V18z" />
              </svg>
              <span>Continue with LinkedIn</span>
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#E2E8F0]" />
            <span className="text-[11px] font-semibold tracking-wider text-[#A0AEC0]">or</span>
            <span className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          <form className="space-y-3.5" onSubmit={submit}>
            <FormRow label="Full name">
              <div className="relative">
                <User size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  className="gx-input gx-input-icon"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
            </FormRow>
            <FormRow label="Work email">
              <div className="relative">
                <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  className="gx-input gx-input-icon"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </FormRow>
            <FormRow label="Company name">
              <input
                className="gx-input"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                required
              />
            </FormRow>
            <FormRow label="Password">
              <div className="relative">
                <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  className="gx-input gx-input-icon"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  style={{ paddingRight: 38 }}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {password.length > 0 ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`h-1 flex-1 rounded-full ${i < strength.score ? 'bg-accent' : 'bg-line'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[10.5px] text-muted">{strength.label}</span>
                </div>
              ) : null}
            </FormRow>
            <FormRow label="Confirm password">
              <div className="relative">
                <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  className="gx-input gx-input-icon"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  required
                  aria-invalid={!passwordsMatch}
                  style={{ borderColor: !passwordsMatch ? 'var(--color-danger)' : undefined }}
                />
              </div>
              {!passwordsMatch ? <p className="mt-1 text-[11px] text-danger">Passwords do not match.</p> : null}
            </FormRow>

            <label className="flex items-start gap-2.5 text-[12px] text-muted cursor-pointer">
              <BrandCheckbox
                checked={terms}
                onChange={setTerms}
                ariaLabel="Accept Terms of Service and Privacy Policy"
                className="mt-0.5"
              />
              <span>
                I agree to the{' '}
                <a href="#terms" className="font-medium text-accent hover:underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="#privacy" className="font-medium text-accent hover:underline">
                  Privacy Policy
                </a>
                .
              </span>
            </label>

            {error ? (
              <div className="rounded-lg border border-transparent bg-danger-soft px-3 py-2 text-[12px] text-danger">{error}</div>
            ) : null}
            <Button variant="primary" className="w-full" type="submit" loading={busy}>
              Create workspace <ArrowRight size={14} />
            </Button>
          </form>

          <p className="mt-5 text-center text-[13px] text-[#718096]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#FF5A1F] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
