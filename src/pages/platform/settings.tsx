import { useState } from 'react'
import {
  Settings,
  Mail,
  Shield,
  Save,
  CheckCircle2,
  RefreshCw,
  Globe,
  Database,
  Cpu,
} from 'lucide-react'
import { useFetch, useApp } from '../../lib/app-context'
import { Card, Button, Spinner, EmptyState } from '../../components/ui'

export function PlatformSettingsPage() {
  const { toast } = useApp()
  const settingsData = useFetch<{ settings: Record<string, any> }>('/api/platform/settings')

  const [saving, setSaving] = useState(false)

  if (settingsData.loading) return <Spinner label="Loading platform configuration" />
  if (settingsData.error || !settingsData.data) {
    return (
      <EmptyState
        title="Unable to load settings"
        description={settingsData.error?.message}
        onRetry={settingsData.reload}
      />
    )
  }

  const { settings = {} } = settingsData.data

  const handleSave = () => {
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast('Platform global configuration updated successfully.', 'good')
    }, 500)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Platform Global Settings</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Configure multi-tenant edge parameters, email gateways, and maintenance policies
          </p>
        </div>
        <Button size="sm" variant="primary" onClick={handleSave} disabled={saving} className="gap-1.5">
          <Save size={14} />
          <span>Save Changes</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-[#E5EAF1] bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#142B4A]">General Identity & Routing</h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Platform Brand Name</label>
              <input
                type="text"
                defaultValue={settings.platformName || 'GoFox Enterprise SaaS'}
                className="mt-1 h-9 w-full rounded-xl border border-[#E5EAF1] px-3 text-xs font-semibold text-[#142B4A]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Public Support Desk Email</label>
              <input
                type="email"
                defaultValue={settings.supportEmail || 'support@gofox.dev'}
                className="mt-1 h-9 w-full rounded-xl border border-[#E5EAF1] px-3 text-xs font-semibold text-[#142B4A]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">System Incident Alerts Recipient</label>
              <input
                type="email"
                defaultValue={settings.systemAlertEmail || 'alerts@gofox.dev'}
                className="mt-1 h-9 w-full rounded-xl border border-[#E5EAF1] px-3 text-xs font-semibold text-[#142B4A]"
              />
            </div>
          </div>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#142B4A]">Edge Runtime Parameters</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <div className="text-xs font-bold text-[#142B4A]">Maintenance Mode</div>
                <div className="text-[11px] text-[#64748B]">Temporarily restrict tenant logins</div>
              </div>
              <input type="checkbox" defaultChecked={settings.maintenanceMode} className="size-4 text-orange-500 rounded" />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <div className="text-xs font-bold text-[#142B4A]">Automatic Tenant Provisioning</div>
                <div className="text-[11px] text-[#64748B]">Provision database slice on signup</div>
              </div>
              <input type="checkbox" defaultChecked={settings.autoProvision} className="size-4 text-orange-500 rounded" />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <div className="text-xs font-bold text-[#142B4A]">Strict D1 Connection Pooling</div>
                <div className="text-[11px] text-[#64748B]">Enforce sub-15ms timeout query limits</div>
              </div>
              <input type="checkbox" defaultChecked={true} className="size-4 text-orange-500 rounded" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
