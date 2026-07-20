import { useState } from 'react'
import { useBalances } from '../hooks/useBalances'
import { useConfirm } from './confirmContext'
import { buildPayment } from '../services/transactions'
import { decodeCurrency, isValidXrplAddress } from '../utils/format'

/** Sentinel value for the native asset in the asset picker. */
const XRP = 'XRP'

export function Send() {
  const { balances, refresh } = useBalances()
  const { submit } = useConfirm()

  const [asset, setAsset] = useState<string>(XRP)
  const [destination, setDestination] = useState('')
  const [amount, setAmount] = useState('')
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lines = balances?.lines ?? []
  const selectedLine = lines.find((l) => `${l.currency}:${l.issuer}` === asset)

  const send = async () => {
    setError(null)
    if (!isValidXrplAddress(destination)) {
      setError('Введите корректный адрес получателя (r...).')
      return
    }
    if (!amount || Number(amount) <= 0) {
      setError('Введите сумму больше нуля.')
      return
    }
    const destinationTag = tag.trim() ? Number(tag) : undefined
    if (destinationTag !== undefined && (!Number.isInteger(destinationTag) || destinationTag < 0)) {
      setError('Destination Tag должен быть целым неотрицательным числом.')
      return
    }

    setBusy(true)
    try {
      const tx =
        asset === XRP
          ? buildPayment({ destination, destinationTag, amountXrp: amount })
          : buildPayment({
              destination,
              destinationTag,
              token: { currency: selectedLine!.currency, issuer: selectedLine!.issuer, value: amount },
            })
      const result = await submit(tx, 'Отправка')
      if (result.success) {
        setAmount('')
        setDestination('')
        setTag('')
        await refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
      <h3 className="mb-3 text-sm font-semibold text-white">Отправить</h3>

      <label className="mb-2 block text-xs text-slate-400">
        Актив
        <select
          value={asset}
          onChange={(e) => setAsset(e.target.value)}
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        >
          <option value={XRP}>XRP</option>
          {lines.map((l) => (
            <option key={`${l.currency}:${l.issuer}`} value={`${l.currency}:${l.issuer}`}>
              {decodeCurrency(l.currency)} · {l.issuer.slice(0, 8)}…
            </option>
          ))}
        </select>
      </label>

      <label className="mb-2 block text-xs text-slate-400">
        Получатель
        <input
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="rEXAMPLE…"
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>

      <label className="mb-2 block text-xs text-slate-400">
        Сумма
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>

      <label className="mb-3 block text-xs text-slate-400">
        Destination Tag (необязательно)
        <input
          type="number"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="напр. 12345"
          className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>

      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

      <button
        onClick={() => void send()}
        disabled={busy}
        className="w-full rounded-lg bg-sky-500 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-50"
      >
        Отправить
      </button>
    </div>
  )
}
