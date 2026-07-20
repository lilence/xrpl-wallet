import { useState } from 'react'
import { useStore } from '../store/useStore'
import { useConfirm } from './confirmContext'
import { buildOfferCreate, estimateMarketOrder, MARKET_SLIPPAGE } from '../services/transactions'
import { useBalances } from '../hooks/useBalances'
import { useOrderBook } from '../hooks/useOrderBook'
import { formatNumber } from '../utils/format'

type OrderType = 'limit' | 'market'

export function Terminal() {
  const pair = useStore((s) => s.selectedPair)
  const { submit } = useConfirm()
  const { refresh } = useBalances()
  const { asks, bids } = useOrderBook(pair)

  const [type, setType] = useState<OrderType>('limit')
  const [amount, setAmount] = useState('')
  const [total, setTotal] = useState('')
  const [busy, setBusy] = useState(false)

  const amountNum = Number(amount)
  const validAmount = Number.isFinite(amountNum) && amountNum > 0

  // Market order estimates from the live book: buying consumes asks, selling
  // consumes bids.
  const buyEst = estimateMarketOrder(asks, validAmount ? amountNum : 0)
  const sellEst = estimateMarketOrder(bids, validAmount ? amountNum : 0)

  const limitReady = validAmount && Number(total) > 0
  const canBuy =
    !busy && pair && (type === 'limit' ? limitReady : validAmount && buyEst.total > 0)
  const canSell =
    !busy && pair && (type === 'limit' ? limitReady : validAmount && sellEst.total > 0)

  const send = async (side: 'buy' | 'sell') => {
    if (!pair || !validAmount) return

    let orderTotal: string
    if (type === 'limit') {
      if (Number(total) <= 0) return
      orderTotal = total
    } else {
      const est = side === 'buy' ? buyEst : sellEst
      if (est.total <= 0) return
      // Allow price to move against us by the slippage tolerance so the IoC
      // offer still crosses the visible book.
      const bounded =
        side === 'buy' ? est.total * (1 + MARKET_SLIPPAGE) : est.total * (1 - MARKET_SLIPPAGE)
      orderTotal = bounded.toFixed(6)
    }

    setBusy(true)
    try {
      const tx = buildOfferCreate({
        side,
        amount,
        total: orderTotal,
        currency: pair.currency,
        issuer: pair.issuer,
        type,
      })
      const label = side === 'buy' ? 'Купить' : 'Продать'
      const result = await submit(tx, `${label} ${pair.name}`)
      if (result.success) await refresh()
    } finally {
      setBusy(false)
    }
  }

  const impliedPrice = limitReady ? Number(total) / amountNum : null

  return (
    <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
      <h3 className="mb-3 text-sm font-semibold text-white">
        Терминал {pair ? `— ${pair.name}` : ''}
      </h3>

      <div className="mb-3 flex rounded-lg bg-slate-800 p-1 text-sm">
        {(['limit', 'market'] as OrderType[]).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`flex-1 rounded-md px-3 py-1 font-medium transition ${
              type === t ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t === 'limit' ? 'Лимитная' : 'Рыночная'}
          </button>
        ))}
      </div>

      <label className="mb-2 block text-xs text-slate-400">
        Количество ({pair?.currencyName ?? 'токен'})
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>

      {type === 'limit' ? (
        <>
          <label className="mb-1 block text-xs text-slate-400">
            Сумма (XRP)
            <input
              type="number"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
            />
          </label>
          <p className="mb-3 h-4 text-xs text-slate-500">
            {impliedPrice != null ? `Цена: ${formatNumber(impliedPrice, 6)} XRP за токен` : ''}
          </p>
        </>
      ) : (
        <div className="mb-3 rounded-lg bg-slate-800/60 px-3 py-2 text-xs text-slate-400">
          Цена и сумма определяются по стакану в момент исполнения (допуск проскальзывания{' '}
          {Math.round(MARKET_SLIPPAGE * 100)}%). Заполнять сумму не нужно.
          {validAmount && (
            <div className="mt-2 space-y-1 text-slate-300">
              <div className="flex justify-between">
                <span>Покупка ≈</span>
                <span className="tabular-nums">
                  {buyEst.total > 0 ? `${formatNumber(buyEst.total, 6)} XRP` : 'нет ликвидности'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Продажа ≈</span>
                <span className="tabular-nums">
                  {sellEst.total > 0 ? `${formatNumber(sellEst.total, 6)} XRP` : 'нет ликвидности'}
                </span>
              </div>
              {(buyEst.partial || sellEst.partial) && (
                <p className="text-amber-400">
                  В стакане недостаточно объёма — часть заявки может не исполниться.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => void send('buy')}
          disabled={!canBuy}
          className="rounded-lg bg-green-600 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50"
        >
          Купить
        </button>
        <button
          onClick={() => void send('sell')}
          disabled={!canSell}
          className="rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          Продать
        </button>
      </div>

      {!pair && <p className="mt-3 text-xs text-slate-500">Выберите пару из списка.</p>}
    </div>
  )
}
