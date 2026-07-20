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
        <div className="flex items-center gap-3">
          <span className="truncate text-base font-semibold text-white">{pair.name}</span>
          <span className="text-sm text-slate-400">Объём: {formatNumber(pair.volume)} XRP</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          <span>Траст-линии: {formatNumber(pair.trustlines, 0)}</span>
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
