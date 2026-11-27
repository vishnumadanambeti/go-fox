import { useEffect, useState } from 'react'
import { ArrowRight, Check, Copy, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useApp } from '../lib/app-context'
import { ApiError } from '../lib/api'
import { Link } from '../lib/router'
import { BrandCheckbox } from '../components/ui'
import {
  currentAuthHost,
  firebaseConfig,
  firebaseErrorText,
  getRedirectIdToken,
  initAnalytics,
  signInWithGoogle,
} from '../lib/firebase'

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" className="shrink-0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.8l7.8 6c1.9-5.7 7.2-10.3 13.6-10.3z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.7c-.3 2.1-1.6 5.2-4.7 7.3l7.6 5.9c4.5-4.2 6.9-10.3 6.9-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.2c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.8-6C.9 16.4 0 20.1 0 23.7c0 3.6.9 7.3 2.6 10.5l7.8-6z"
      />
      <path
        fill="#34A853"
        d="M24 47.5c6.2 0 11.5-2 15.3-5.5l-7.6-5.9c-2 1.4-4.7 2.4-7.7 2.4-6.4 0-11.7-4.6-13.6-10.3l-7.8 6C6.5 42.1 14.6 47.5 24 47.5z"
      />
    </svg>
  )
}

export function LoginPage() {
  const { login, loginWithToken } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [ssoError, setSsoError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ssoBusy, setSsoBusy] = useState(false)
  const [showDomainFix, setShowDomainFix] = useState(false)
  const [copiedHost, setCopiedHost] = useState(false)

  useEffect(() => {
    void initAnalytics()
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const token = await getRedirectIdToken()
      if (!token || cancelled) return
      setSsoBusy(true)
      try {
        await loginWithToken(token)
      } catch (err) {
        if (err instanceof ApiError) setSsoError(err.message)
        else setSsoError(firebaseErrorText(err))
      } finally {
        if (!cancelled) setSsoBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loginWithToken])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Sign in failed', 'UNKNOWN', 0))
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setSsoBusy(true)
    setSsoError(null)
    setError(null)
    try {
      const idToken = await signInWithGoogle()
      await loginWithToken(idToken)
    } catch (err) {
      if (err instanceof Error && err.message === 'REDIRECT_STARTED') return
      if (err instanceof ApiError) setSsoError(err.message)
      else setSsoError(firebaseErrorText(err))
      setShowDomainFix(
        /not yet authorised|unauthorized-domain/i.test(
          String((err as Error)?.message ?? (err as { code?: string })?.code ?? ''),
        ),
      )
    } finally {
      setSsoBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-white select-none lg:h-screen lg:overflow-hidden">
      {/* =================================================================== LEFT PANEL: VIDEO (52-53% WIDTH) */}
      <div className="relative hidden h-full w-[52%] xl:w-[53%] lg:flex items-center justify-center overflow-hidden bg-[#FF7A00] border-r border-black/5">
        {/* Full-Bleed High-Res Fox Video (hidden if user prefers reduced motion) */}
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

        {/* Floating Micro Trust Pill in Bottom Left */}
        <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-1.5 backdrop-blur-md text-[11.5px] font-semibold text-[#17243A] border border-black/5 shadow-md">
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-time Enterprise CRM Intelligence</span>
        </div>
      </div>

      {/* =================================================================== RIGHT PANEL: LOGIN FORM (47-48% WIDTH) */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto bg-white px-6 py-8 sm:px-10 lg:h-full lg:w-[48%] xl:w-[47%] lg:px-10 xl:px-14">
        <div className="w-full max-w-[440px] sm:max-w-[460px]">
          {/* Brand Header on Right Panel */}
          <div className="mb-5 flex items-center justify-center">
            <img
              src="/brand/gofox-foxy-logo.png"
              alt="GoFox Foxy"
              className="h-9 w-auto object-contain"
            />
          </div>

          {/* Login Heading */}
          <div className="text-center mb-6">
            <h2 className="text-[26px] font-bold tracking-tight text-[#17243A] sm:text-[28px]">
              Welcome back
            </h2>
            <p className="mt-1.5 text-[13.5px] font-normal text-[#718096]">
              Please sign in using your registered credentials.
            </p>
          </div>

          {/* Continue with Google & LinkedIn */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void google()}
              disabled={ssoBusy}
              className="flex h-[46px] w-full items-center justify-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#17243A] shadow-2xs transition-all hover:border-[#CBD5E1] hover:bg-[#F8FAFC] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {ssoBusy ? (
                <span className="size-4 animate-spin rounded-full border-2 border-[#CBD5E1] border-t-[#FF5A1F]" />
              ) : (
                <GoogleMark />
              )}
              <span>{ssoBusy ? 'Verifying with Google…' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setSsoError('LinkedIn SSO requires an OIDC LinkedIn provider configured in Firebase Authentication → Sign-in method.')
              }
              className="flex h-[46px] w-full items-center justify-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#17243A] shadow-2xs transition-all hover:border-[#CBD5E1] hover:bg-[#F8FAFC] active:scale-[0.99] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <rect width="24" height="24" rx="4" fill="#0A66C2" />
                <path fill="#fff" d="M7.5 18H5V9.5h2.5V18zM6.25 8.4a1.45 1.45 0 1 1 0-2.9 1.45 1.45 0 0 1 0 2.9zM19 18h-2.5v-4.3c0-1.05-.02-2.4-1.45-2.4-1.46 0-1.68 1.14-1.68 2.32V18H10.9V9.5h2.4v1.16h.03c.33-.63 1.15-1.3 2.37-1.3 2.53 0 3 1.67 3 3.84V18z" />
              </svg>
              <span>Continue with LinkedIn</span>
            </button>
          </div>

          {/* SSO Error Banner */}
          {ssoError && (
            <div className="mt-3 rounded-[10px] border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-700 space-y-2">
              <p className="font-semibold">{ssoError}</p>
              {ssoError.includes('No workspace member') && (
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF5A1F] hover:underline"
                >
                  Create a new workspace with this Google account →
                </Link>
              )}
              {showDomainFix && (
                <div className="mt-2 rounded-lg border border-rose-200 bg-white p-2.5 text-[11px] text-[#17243A]">
                  <p className="font-semibold text-[#17243A]">Firebase Domain Whitelist Required:</p>
                  <ol className="mt-1 list-decimal space-y-1 pl-4 text-[#4A5568]">
                    <li>
                      Firebase Console → Project <code className="font-mono text-rose-600">{firebaseConfig.projectId}</code>
                    </li>
                    <li>Authentication → Settings → Authorized domains</li>
                    <li>Add the origin below, then retry Google sign-in.</li>
                  </ol>
                  <div className="mt-2 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded bg-slate-100 px-2 py-1 font-mono text-[11px]">
                      {currentAuthHost() || 'localhost:3001'}
                    </code>
                    <button
                      type="button"
                      className="shrink-0 rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium hover:bg-slate-50 flex items-center gap-1"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(currentAuthHost())
                          setCopiedHost(true)
                          window.setTimeout(() => setCopiedHost(false), 1500)
                        } catch {
                          /* clipboard fallback */
                        }
                      }}
                    >
                      {copiedHost ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      {copiedHost ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* OR Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#E2E8F0]" />
            <span className="text-[11px] font-semibold tracking-wider text-[#A0AEC0]">or</span>
            <span className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          {/* Email / Password Form */}
          <form className="space-y-5" onSubmit={submit}>
            {/* Work email */}
            <div>
              <label className="block text-[13px] font-semibold text-[#17243A] mb-1.5" htmlFor="work-email">
                Work email
              </label>
              <div className="relative flex items-center">
                <Mail size={16} className="pointer-events-none absolute left-3.5 text-[#A0AEC0]" />
                <input
                  id="work-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="h-[46px] w-full rounded-[10px] border border-[#E2E8F0] bg-white pl-10 pr-3.5 text-[13.5px] text-[#17243A] placeholder-[#A0AEC0] transition-colors focus:border-[#FF5A1F] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/20"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[13px] font-semibold text-[#17243A] mb-1.5" htmlFor="password">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock size={16} className="pointer-events-none absolute left-3.5 text-[#A0AEC0]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="h-[46px] w-full rounded-[10px] border border-[#E2E8F0] bg-white pl-10 pr-10 text-[13.5px] text-[#17243A] placeholder-[#A0AEC0] transition-colors focus:border-[#FF5A1F] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/20"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  className="absolute right-3 text-[#A0AEC0] hover:text-[#17243A] transition-colors"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password Row */}
            <div className="flex items-center justify-between text-[13px] pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-[#4A5568]">
                <BrandCheckbox
                  checked={remember}
                  onChange={setRemember}
                  ariaLabel="Remember me"
                />
                <span className="font-normal select-none">Remember me</span>
              </label>
              <Link to="/forgot-password" className="font-medium text-[#FF5A1F] hover:underline transition-colors">
                Forgot password?
              </Link>
            </div>

            {/* General Form Error */}
            {error && (
              <div className="rounded-[9px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700">
                {error.message}
              </div>
            )}

            {/* Primary Sign-in Button */}
            <button
              type="submit"
              disabled={busy}
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#FF5A1F] text-[14.5px] font-semibold text-white shadow-[0_2px_10px_rgba(255,90,31,0.30)] transition-all hover:bg-[#E54F17] hover:shadow-[0_4px_16px_rgba(255,90,31,0.40)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-5 text-center space-y-2 text-[13px] text-[#718096]">
            <div>
              Forgot your password?{' '}
              <Link to="/forgot-password" className="font-semibold text-[#FF5A1F] hover:underline">
                Reset password
              </Link>
            </div>
            <div>
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-semibold text-[#FF5A1F] hover:underline">
                Sign up
              </Link>
            </div>
            <p className="pt-2 text-[11.5px] text-[#94A3B8]">
              By continuing, you agree to our{' '}
              <a href="#terms" className="underline hover:text-[#475569]">Terms of Service</a> and{' '}
              <a href="#privacy" className="underline hover:text-[#475569]">Privacy Policy</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
