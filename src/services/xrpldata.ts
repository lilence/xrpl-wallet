import { type NetworkId, type TradingPair } from '../types'
import { decodeCurrency } from '../utils/format'

/**
 * Aggregated data provider. Defaults to XRPLMeta, a public XRPL aggregation API
 * that returns tokens with 24h volume, trustline counts and issuer metadata.
 * Override with VITE_XRPLDATA_API.
 */
const BASE = import.meta.env.VITE_XRPLDATA_API ?? 'https://s1.xrplmeta.org'

interface XrplMetaToken {
  currency: string
  issuer: string
  meta?: {
    token?: { name?: string; trust_level?: number }
    issuer?: { name?: string; domain?: string; trust_level?: number; kyc?: boolean }
  }
  metrics?: {
    trustlines?: number
    volume_24h?: string | number
    price?: string | number
  }
}

interface XrplMetaTokensResponse {
  count: number
  tokens: XrplMetaToken[]
}

function toNumber(v: string | number | undefined): number {
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) ? (n as number) : 0
}

/**
 * Fetch trading pairs (token/XRP) sorted by open trustline count, descending.
 * XRPLMeta only tracks Mainnet; on Testnet the list will be empty.
 */
export async function fetchTradingPairs(network: NetworkId, limit = 50): Promise<TradingPair[]> {
  if (network !== 'mainnet') return []

  const url = `${BASE}/tokens?sort_by=trustlines&limit=${limit}&offset=0`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`xrpldata API error: ${res.status} ${res.statusText}`)
  }
  const data = (await res.json()) as XrplMetaTokensResponse

  return data.tokens.map((t) => {
    const currencyName = t.meta?.token?.name ?? decodeCurrency(t.currency)
    return {
      name: `${currencyName}/XRP`,
      currency: t.currency,
      currencyName,
      issuer: t.issuer,
      volume: toNumber(t.metrics?.volume_24h),
      trustlines: toNumber(t.metrics?.trustlines),
      domain: t.meta?.issuer?.domain,
      trustLevel: t.meta?.token?.trust_level ?? t.meta?.issuer?.trust_level,
      kyc: t.meta?.issuer?.kyc,
    }
  })
}
