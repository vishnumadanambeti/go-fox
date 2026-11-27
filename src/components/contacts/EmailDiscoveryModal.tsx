import React, { useState } from 'react'
import { Search, Mail, CheckCircle2, Copy, Sparkles, AlertCircle } from 'lucide-react'
import { Modal, Button, cx } from '../ui'
import { post } from '../../lib/api'
import { useApp } from '../../lib/app-context'

export function EmailDiscoveryModal({
  open,
  onClose,
  initialFirstName = '',
  initialLastName = '',
  initialDomain = '',
  onSelectEmail,
}: {
  open: boolean
  onClose: () => void
  initialFirstName?: string
  initialLastName?: string
  initialDomain?: string
  onSelectEmail?: (email: string) => void
}) {
  const { toast } = useApp()
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [domain, setDomain] = useState(initialDomain)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<{
    domain: string
    best_match?: { email: string; pattern: string; confidence: number; status: string }
    permutations: { email: string; pattern: string; confidence: number; status: string }[]
    deliverability_score: number
  } | null>(null)

  React.useEffect(() => {
    if (open) {
      setFirstName(initialFirstName)
      setLastName(initialLastName)
      setDomain(initialDomain)
      setResults(null)
    }
  }, [open, initialFirstName, initialLastName, initialDomain])

  const handleDiscover = async () => {
    if (!firstName.trim() || !domain.trim()) {
      toast('First name and company domain are required.', 'bad')
      return
    }

    setLoading(true)
    try {
      const res = await post<{
        ok: boolean
        domain: string
        best_match?: { email: string; pattern: string; confidence: number; status: string }
        permutations: { email: string; pattern: string; confidence: number; status: string }[]
        deliverability_score: number
      }>('/api/contacts/email-discovery', {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        company_domain: domain.trim(),
      })

      setResults(res)
    } catch {
      toast('Email discovery failed. Check company domain.', 'bad')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Enterprise Email Discovery & Validation" size="md">
      <div className="space-y-4">
        <p className="text-[12.5px] text-muted">
          Generate and verify corporate email address permutations based on target company MX records and deliverability patterns.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11.5px] font-bold text-ink mb-1">First Name</label>
            <input
              type="text"
              className="gx-input w-full text-[12.5px]"
              placeholder="e.g. Satya"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold text-ink mb-1">Last Name</label>
            <input
              type="text"
              className="gx-input w-full text-[12.5px]"
              placeholder="e.g. Nadella"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11.5px] font-bold text-ink mb-1">Company Domain</label>
          <input
            type="text"
            className="gx-input w-full text-[12.5px]"
            placeholder="e.g. microsoft.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
        </div>

        <div className="flex justify-end">
          <Button
            size="sm"
            variant="primary"
            onClick={handleDiscover}
            loading={loading}
            className="bg-[#FF641E] hover:bg-[#E55515]"
          >
            <Sparkles size={13} /> Discover Verified Email
          </Button>
        </div>

        {results && (
          <div className="rounded-xl border border-line bg-surface-2/40 p-4 space-y-3 pt-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-bold text-ink">Discovered Permutations</span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600">
                {results.deliverability_score}% Deliverability Score
              </span>
            </div>

            <div className="space-y-2">
              {results.permutations.map((perm, idx) => (
                <div
                  key={perm.email}
                  className={cx(
                    'flex items-center justify-between p-2.5 rounded-xl border text-[12px] transition',
                    idx === 0
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-line bg-surface hover:bg-surface-2'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink">{perm.email}</span>
                      {idx === 0 && (
                        <span className="rounded bg-emerald-500/20 text-emerald-600 text-[10px] font-bold px-1.5 py-0.2">
                          Best Match
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] text-muted">{perm.pattern} • {perm.confidence}% confidence</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(perm.email)
                        toast('Copied email to clipboard', 'good')
                      }}
                      className="p-1 text-muted hover:text-ink rounded"
                      title="Copy email"
                    >
                      <Copy size={13} />
                    </button>
                    {onSelectEmail && (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => {
                          onSelectEmail(perm.email)
                          onClose()
                        }}
                      >
                        Use Email
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
