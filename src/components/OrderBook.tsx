import { useOrderBook } from '../hooks/useOrderBook'
import { useStore } from '../store/useStore'
import { formatNumber } from '../utils/format'
import { type OrderBookLevel } from '../types'

export function OrderBook() {
  const pair = useStore((s) => s.selectedPair)
  const { asks, bids, lastPrice, loading, error } = useOrderBook(pair)

  if (!pair) {
    return (
      <Panel>
        <p className="text-sm text-slate-400">Выберите пару, чтобы увидеть стакан.</p>
      </Panel>
    )
  }

  return (
    <Panel>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Стакан — {pair.name}</h3>
        {loading && <span className="text-xs text-slate-500">обновление…</span>}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="grid grid-cols-2 px-1 text-xs text-slate-500">
        <span>Цена (XRP)</span>
        <span className="text-right">Объём</span>
      </div>

      {/* Top: 7 asks (sell) */}
      <div className="mt-1 flex flex-col-reverse">
        {padLevels(asks).map((lvl, i) => (
          <Row key={`ask-${i}`} level={lvl} tone="ask" />
        ))}
      </div>

      {/* Center: last trade price */}
      <div className="my-2 rounded-lg bg-slate-800 py-2 text-center text-lg font-bold text-white">
        {lastPrice != null ? `${formatNumber(lastPrice)} XRP` : '—'}
      </div>

      {/* Bottom: 7 bids (buy) */}
      <div className="flex flex-col">
        {padLevels(bids).map((lvl, i) => (
          <Row key={`bid-${i}`} level={lvl} tone="bid" />
        ))}
      </div>
    </Panel>
  )
}

function padLevels(levels: OrderBookLevel[]): (OrderBookLevel | null)[] {
  const out: (OrderBookLevel | null)[] = [...levels]
  while (out.length < 7) out.push(null)
  return out.slice(0, 7)
}

function Row({ level, tone }: { level: OrderBookLevel | null; tone: 'ask' | 'bid' }) {
  const color = tone === 'ask' ? 'text-red-400' : 'text-green-400'
  return (
    <div className="grid grid-cols-2 px-1 py-0.5 text-sm tabular-nums">
      <span className={color}>{level ? formatNumber(level.price) : '—'}</span>
      <span className="text-right text-slate-300">{level ? formatNumber(level.amount) : '—'}</span>
    </div>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">{children}</div>
}
