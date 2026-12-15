import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { Link } from '../lib/router'
import { Button, FormRow, isValidClientEmail } from '../components/ui'
import { firebaseErrorText, sendPasswordReset } from '../lib/firebase'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    setError(null)
    const clean = email.trim()
    if (!isValidClientEmail(clean)) {
      setError('Enter a valid work email address (e.g. name@company.com).')
      return
    }
    setBusy(true)
    try {
      await sendPasswordReset(clean)
      setSubmitted(true)
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
      // Avoid enumerating whether an account exists for auth/user-not-found, while surfacing real config/rate errors
      if (code === 'auth/user-not-found') {
        setSubmitted(true)
      } else {
        setError(firebaseErrorText(err))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-line bg-surface p-8 shadow-[var(--shadow-card)]">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
            <ArrowLeft size={13} /> Back to sign in
          </Link>
          <span className="inline-flex items-center rounded-xl bg-white px-2.5 py-1 shadow-xs border border-black/5">
            <img src="/brand/gofox-foxy-logo.png" alt="GoFox Foxy" className="h-6 w-auto object-contain" />
          </span>
        </div>
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Enter your registered work email and Firebase Authentication will send a secure password-reset link.
        </p>
        {submitted ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-good-soft px-3.5 py-3 text-[12.5px] text-good">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <div>
                Password reset request accepted for <span className="font-semibold">{email.trim()}</span>. Check your inbox (and spam folder) for the reset link.
              </div>
            </div>
            <Link
              to="/login"
              className="flex h-10 w-full items-center justify-center rounded-xl bg-[#FF5A1F] text-[13px] font-semibold text-white hover:bg-[#E54F17] transition"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-3.5" onSubmit={submit} noValidate>
            <FormRow label="Work email" error={error ?? undefined}>
              <div className="relative">
                <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  className="gx-input gx-input-icon"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError(null)
                  }}
                  required
                />
              </div>
            </FormRow>
            <Button variant="primary" className="w-full" type="submit" loading={busy}>
              Send reset link
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
