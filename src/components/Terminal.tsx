import { useState } from 'react'
import { useStore } from '../store/useStore'
import { useConfirm } from './confirmContext'
import { buildOfferCreate } from '../services/transactions'
import { useBalances } from '../hooks/useBalances'

type OrderType = 'limit' | 'market'

export function Terminal() {
  const pair = useStore((s) => s.selectedPair)
  const { submit } = useConfirm()
  const { refresh } = useBalances()

  const [type, setType] = useState<OrderType>('limit')
  const [amount, setAmount] = useState('')
  const [total, setTotal] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (side: 'buy' | 'sell') => {
    if (!pair) return
    if (!amount || !total) return
    setBusy(true)
    try {
      const tx = buildOfferCreate({
        side,
        amount,
        total,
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

  const disabled = !pair || busy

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

      <label className="mb-3 block text-xs text-slate-400">
        Сумма (XRP)
        <input
          type="number"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          placeholder="0.00"
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => void send('buy')}
          disabled={disabled}
          className="rounded-lg bg-green-600 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50"
        >
          Купить
        </button>
        <button
          onClick={() => void send('sell')}
          disabled={disabled}
          className="rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          Продать
        </button>
      </div>

      {!pair && <p className="mt-3 text-xs text-slate-500">Выберите пару из списка.</p>}
    </div>
  )
}
