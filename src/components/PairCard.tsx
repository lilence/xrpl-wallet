import { useState } from 'react'
import { type TradingPair } from '../types'
import { formatNumber, shortAddress } from '../utils/format'
import { useIssuerDomain } from '../hooks/useIssuerDomain'
import { useConfirm } from './confirmContext'
import { buildTrustSet } from '../services/transactions'
import { useBalances } from '../hooks/useBalances'

// Default trust line limit when opening a line.
const DEFAULT_LIMIT = '1000000000'

interface Props {
  pair: TradingPair
  selected: boolean
  onSelect: (pair: TradingPair) => void
}

export function PairCard({ pair, selected, onSelect }: Props) {
  const domain = useIssuerDomain(pair.issuer, pair.domain)
  const { balances, refresh } = useBalances()
  const { submit } = useConfirm()
  const [busy, setBusy] = useState(false)

  const hasTrustLine = Boolean(
    balances?.lines.some((l) => l.currency === pair.currency && l.issuer === pair.issuer),
  )

  // XRPLMeta curates a trust rating (0–3); 3 = well-known/verified issuer.
  const verified = (pair.trustLevel ?? 0) >= 3
  const credible = (pair.trustLevel ?? 0) === 2

  const handleTrust = async () => {
    setBusy(true)
    try {
      const limit = hasTrustLine ? '0' : DEFAULT_LIMIT
      const tx = buildTrustSet(pair.currency, pair.issuer, limit)
      const title = hasTrustLine ? 'Разорвать линию доверия' : 'Провести линию доверия'
      const result = await submit(tx, title)
      if (result.success) await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      onClick={() => onSelect(pair)}
      className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-slate-900 px-5 py-4 ring-1 transition hover:bg-slate-800/80 ${
        selected ? 'ring-sky-500' : 'ring-white/10'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-base font-semibold text-white">{pair.name}</span>
          {verified && (
            <span
              title="Проверенный эмитент (XRPLMeta trust level 3). Не является финансовой гарантией."
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30"
            >
              ✓ Проверен
            </span>
          )}
          {!verified && credible && (
            <span
              title="Известный эмитент (XRPLMeta trust level 2)."
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-400 ring-1 ring-sky-500/30"
            >
              Известный
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          <span>Траст-линии: {formatNumber(pair.trustlines, 0)}</span>
          <span>Объём 24ч: {formatNumber(pair.volume)} XRP</span>
          <span>Domain: {domain || '—'}</span>
          <span title={pair.issuer}>Issuer: {shortAddress(pair.issuer)}</span>
        </div>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation()
          void handleTrust()
        }}
        disabled={busy}
        className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${
          hasTrustLine ? 'bg-untrust hover:bg-blue-900' : 'bg-trust hover:bg-amber-500'
        }`}
      >
        {hasTrustLine ? 'Разорвать линию доверия' : 'Провести линию доверия'}
      </button>
    </div>
  )
}
