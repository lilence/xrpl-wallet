import { useState } from 'react'
import { useBalances } from '../hooks/useBalances'
import { useConfirm } from './confirmContext'
import { buildTrustSet } from '../services/transactions'
import { isValidXrplAddress } from '../utils/format'
import { decodeCurrency, formatNumber, shortAddress } from '../utils/format'

const DEFAULT_LIMIT = '1000000000'

export function TrustLines() {
  const { balances, refresh } = useBalances()
  const { submit } = useConfirm()

  const [currency, setCurrency] = useState('')
  const [issuer, setIssuer] = useState('')
  const [limit, setLimit] = useState(DEFAULT_LIMIT)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lines = balances?.lines ?? []

  const addLine = async () => {
    setError(null)
    const code = currency.trim()
    if (code.length < 3) {
      setError('Укажите код валюты (например USD или 40-символьный hex).')
      return
    }
    if (!isValidXrplAddress(issuer)) {
      setError('Некорректный адрес эмитента (r...).')
      return
    }
    if (!limit || Number(limit) <= 0) {
      setError('Лимит должен быть положительным.')
      return
    }
    setBusy(true)
    try {
      const tx = buildTrustSet(code, issuer.trim(), limit)
      const result = await submit(tx, 'Провести линию доверия')
      if (result.success) {
        setCurrency('')
        setIssuer('')
        setLimit(DEFAULT_LIMIT)
        await refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  const removeLine = async (lineCurrency: string, lineIssuer: string) => {
    setBusy(true)
    try {
      const tx = buildTrustSet(lineCurrency, lineIssuer, '0')
      const result = await submit(tx, 'Разорвать линию доверия')
      if (result.success) await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
      <h3 className="mb-3 text-sm font-semibold text-white">Линии доверия</h3>

      <div className="space-y-2">
        {lines.length === 0 && <p className="text-xs text-slate-500">Линии доверия не установлены.</p>}
        {lines.map((line) => {
          const removable = Number(line.balance) === 0
          return (
            <div
              key={`${line.currency}-${line.issuer}`}
              className="flex items-center justify-between gap-3 rounded-lg bg-slate-800 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">{decodeCurrency(line.currency)}</div>
                <div className="text-xs text-slate-400" title={line.issuer}>
                  {shortAddress(line.issuer)} · баланс {formatNumber(Number(line.balance), 4)}
                </div>
              </div>
              <button
                onClick={() => void removeLine(line.currency, line.issuer)}
                disabled={busy || !removable}
                title={removable ? 'Разорвать линию доверия' : 'Сначала обнулите баланс токена'}
                className="shrink-0 rounded-lg bg-untrust px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-40"
              >
                Разорвать
              </button>
            </div>
          )
        })}
      </div>

      <div className="mt-4 border-t border-white/10 pt-4">
        <h4 className="mb-2 text-xs font-semibold uppercase text-slate-400">Добавить линию доверия</h4>
        <label className="mb-2 block text-xs text-slate-400">
          Код валюты
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            placeholder="USD"
            className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
          />
        </label>
        <label className="mb-2 block text-xs text-slate-400">
          Эмитент
          <input
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="rISSUER…"
            className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
          />
        </label>
        <label className="mb-3 block text-xs text-slate-400">
          Лимит
          <input
            type="number"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
          />
        </label>
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
        <button
          onClick={() => void addLine()}
          disabled={busy}
          className="w-full rounded-lg bg-trust py-2 text-sm font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
        >
          Провести линию доверия
        </button>
      </div>
    </div>
  )
}
