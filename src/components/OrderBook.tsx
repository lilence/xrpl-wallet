import { useOrderBook } from '../hooks/useOrderBook'
import { useStore } from '../store/useStore'
import { formatNumber } from '../utils/format'
import { type OrderBookLevel } from '../types'

const ROWS = 7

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

  const token = pair.currencyName
  const empty = asks.length === 0 && bids.length === 0
  // Scale depth bars against the largest visible amount on either side.
  const maxAmount = Math.max(1, ...asks.map((l) => l.amount), ...bids.map((l) => l.amount))

  return (
    <Panel>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Стакан — {pair.name}</h3>
        {loading && <span className="text-xs text-slate-500">обновление…</span>}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="grid grid-cols-3 gap-2 px-1 pb-1 text-[11px] uppercase tracking-wide text-slate-500">
        <span>Цена, XRP</span>
        <span className="text-right">Кол-во, {token}</span>
        <span className="text-right">Сумма, XRP</span>
      </div>

      {empty && !loading && (
        <p className="py-6 text-center text-xs text-slate-500">
          В книге ордеров нет лимитных заявок для этой пары. Ликвидность может быть в AMM-пуле.
        </p>
      )}

      {!empty && (
        <>
          {/* Sell side (asks): sellers of the token, red. Best (lowest) price nearest the middle. */}
          <SideLabel text={`Продажа ${token}`} color="text-red-400" />
          <div className="flex flex-col-reverse">
            {padLevels(asks).map((lvl, i) => (
              <Row key={`ask-${i}`} level={lvl} tone="ask" maxAmount={maxAmount} />
            ))}
          </div>

          {/* Middle: last price (mid of best bid/ask). */}
          <div className="my-2 rounded-lg bg-slate-800 py-2 text-center">
            <div className="text-lg font-bold text-white">
              {lastPrice != null ? `${formatNumber(lastPrice)} XRP` : '—'}
            </div>
            <div className="text-[10px] uppercase tracking-wide text-slate-500">Последняя цена</div>
          </div>

          {/* Buy side (bids): buyers of the token, green. Best (highest) price nearest the middle. */}
          <SideLabel text={`Покупка ${token}`} color="text-green-400" />
          <div className="flex flex-col">
            {padLevels(bids).map((lvl, i) => (
              <Row key={`bid-${i}`} level={lvl} tone="bid" maxAmount={maxAmount} />
            ))}
          </div>
        </>
      )}
    </Panel>
  )
}

function SideLabel({ text, color }: { text: string; color: string }) {
  return <div className={`px-1 py-1 text-[11px] font-semibold ${color}`}>{text}</div>
}

function padLevels(levels: OrderBookLevel[]): (OrderBookLevel | null)[] {
  const out: (OrderBookLevel | null)[] = [...levels]
  while (out.length < ROWS) out.push(null)
  return out.slice(0, ROWS)
}

function Row({
  level,
  tone,
  maxAmount,
}: {
  level: OrderBookLevel | null
  tone: 'ask' | 'bid'
  maxAmount: number
}) {
  const color = tone === 'ask' ? 'text-red-400' : 'text-green-400'
  const bar = tone === 'ask' ? 'bg-red-500/10' : 'bg-green-500/10'
  const width = level ? Math.min(100, (level.amount / maxAmount) * 100) : 0
  const sum = level ? level.price * level.amount : 0

  return (
    <div className="relative grid grid-cols-3 gap-2 px-1 py-0.5 text-sm tabular-nums">
      {level && (
        <div
          className={`absolute inset-y-0 right-0 rounded-sm ${bar}`}
          style={{ width: `${width}%` }}
        />
      )}
      <span className={`relative ${color}`}>{level ? formatNumber(level.price) : '—'}</span>
      <span className="relative text-right text-slate-300">
        {level ? formatNumber(level.amount) : '—'}
      </span>
      <span className="relative text-right text-slate-400">
        {level ? formatNumber(sum) : '—'}
      </span>
    </div>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">{children}</div>
}
