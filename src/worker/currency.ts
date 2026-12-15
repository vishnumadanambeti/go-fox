import { uid, nowIso, type Env } from './db'

export type CurrencyMeta = {
  code: string
  name: string
  symbol: string
  decimals: number
  locale: string
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2, locale: 'en-US' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, locale: 'en-IE' },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimals: 2, locale: 'en-GB' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimals: 2, locale: 'en-IN' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', decimals: 2, locale: 'en-AE' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', decimals: 2, locale: 'en-CA' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', decimals: 2, locale: 'en-AU' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', decimals: 2, locale: 'en-SG' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0, locale: 'ja-JP' },
]

export const CURRENCY_MAP = new Map(SUPPORTED_CURRENCIES.map((c) => [c.code, c]))

export function isValidCurrencyCode(code: string): boolean {
  return CURRENCY_MAP.has(code.toUpperCase())
}

export function roundCurrency(amount: number, currencyCode: string): number {
  const decimals = CURRENCY_MAP.get(currencyCode.toUpperCase())?.decimals ?? 2
  const factor = Math.pow(10, decimals)
  return Math.round((amount + Number.EPSILON) * factor) / factor
}

export async function getOrgCurrencySettings(env: Env, orgId: string) {
  const org = await env.DB.prepare('SELECT currency, currencies FROM orgs WHERE id = ?')
    .bind(orgId)
    .first<{ currency: string | null; currencies: string | null }>()

  const baseCurrency = String(org?.currency || 'USD').toUpperCase()
  const supported = String(org?.currencies || baseCurrency)
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => isValidCurrencyCode(s))
  if (!supported.includes(baseCurrency)) supported.unshift(baseCurrency)

  const rates = await env.DB.prepare(
    `SELECT id, from_currency, to_currency, rate, source, effective_date, created_at
     FROM exchange_rates
     WHERE org_id = ?
     ORDER BY effective_date DESC, created_at DESC
     LIMIT 100`
  )
    .bind(orgId)
    .all<{
      id: string
      from_currency: string
      to_currency: string
      rate: number
      source: string
      effective_date: string
      created_at: string
    }>()

  return {
    baseCurrency,
    supportedCurrencies: supported,
    rates: rates.results,
    catalog: SUPPORTED_CURRENCIES,
  }
}

export async function setExchangeRate(
  env: Env,
  orgId: string,
  fromCurrency: string,
  toCurrency: string,
  rate: number,
  userId: string,
  source = 'manual',
  effectiveDate?: string,
) {
  const from = fromCurrency.trim().toUpperCase()
  const to = toCurrency.trim().toUpperCase()
  if (!isValidCurrencyCode(from) || !isValidCurrencyCode(to)) {
    throw new Error('Unsupported ISO 4217 currency code.')
  }
  if (from === to) {
    throw new Error('Source and target currencies must be different.')
  }
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Exchange rate must be a positive number greater than zero.')
  }

  const id = uid()
  const now = nowIso()
  const eff = effectiveDate?.slice(0, 10) || now.slice(0, 10)
  await env.DB.prepare(
    `INSERT INTO exchange_rates (id, org_id, from_currency, to_currency, rate, source, effective_date, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, orgId, from, to, rate, source, eff, userId, now)
    .run()

  return { id, org_id: orgId, from_currency: from, to_currency: to, rate, source, effective_date: eff, created_at: now }
}

export async function resolveExchangeRate(
  env: Env,
  orgId: string,
  fromCurrency: string,
  toCurrency: string,
): Promise<{ rate: number; source: string; effectiveDate: string } | null> {
  const from = fromCurrency.trim().toUpperCase()
  const to = toCurrency.trim().toUpperCase()
  if (from === to) {
    return { rate: 1, source: 'identity', effectiveDate: nowIso().slice(0, 10) }
  }

  const direct = await env.DB.prepare(
    `SELECT rate, source, effective_date FROM exchange_rates
     WHERE org_id = ? AND from_currency = ? AND to_currency = ?
     ORDER BY effective_date DESC, created_at DESC LIMIT 1`
  )
    .bind(orgId, from, to)
    .first<{ rate: number; source: string; effective_date: string }>()

  if (direct && Number(direct.rate) > 0) {
    return { rate: Number(direct.rate), source: direct.source, effectiveDate: direct.effective_date }
  }

  const inverse = await env.DB.prepare(
    `SELECT rate, source, effective_date FROM exchange_rates
     WHERE org_id = ? AND from_currency = ? AND to_currency = ?
     ORDER BY effective_date DESC, created_at DESC LIMIT 1`
  )
    .bind(orgId, to, from)
    .first<{ rate: number; source: string; effective_date: string }>()

  if (inverse && Number(inverse.rate) > 0) {
    return {
      rate: Number((1 / Number(inverse.rate)).toFixed(8)),
      source: `${inverse.source} (inverse)`,
      effectiveDate: inverse.effective_date,
    }
  }

  return null
}

export async function convertAmount(
  env: Env,
  orgId: string,
  amount: number,
  fromCurrency: string,
  toCurrency: string,
): Promise<{
  originalAmount: number
  fromCurrency: string
  toCurrency: string
  convertedAmount: number
  rate: number
  source: string
  effectiveDate: string
} | null> {
  const resolved = await resolveExchangeRate(env, orgId, fromCurrency, toCurrency)
  if (!resolved) return null
  const converted = roundCurrency(amount * resolved.rate, toCurrency)
  return {
    originalAmount: roundCurrency(amount, fromCurrency),
    fromCurrency: fromCurrency.toUpperCase(),
    toCurrency: toCurrency.toUpperCase(),
    convertedAmount: converted,
    rate: resolved.rate,
    source: resolved.source,
    effectiveDate: resolved.effectiveDate,
  }
}

export async function snapshotTransactionCurrency(
  env: Env,
  orgId: string,
  amount: number,
  txCurrency?: string | null,
): Promise<{
  base_amount: number | null
  base_currency: string
  exchange_rate: number | null
  rate_timestamp: string
}> {
  const org = await env.DB.prepare('SELECT currency FROM orgs WHERE id = ?')
    .bind(orgId)
    .first<{ currency: string | null }>()
  const baseCurrency = String(org?.currency || 'USD').toUpperCase()
  const currency = String(txCurrency || baseCurrency).toUpperCase()
  const now = nowIso()

  if (currency === baseCurrency) {
    return {
      base_amount: roundCurrency(amount, baseCurrency),
      base_currency: baseCurrency,
      exchange_rate: 1,
      rate_timestamp: now,
    }
  }

  const converted = await convertAmount(env, orgId, amount, currency, baseCurrency)
  return {
    base_amount: converted ? converted.convertedAmount : null,
    base_currency: baseCurrency,
    exchange_rate: converted ? converted.rate : null,
    rate_timestamp: now,
  }
}
