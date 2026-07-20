import { useBalances } from '../hooks/useBalances'
import { useStore } from '../store/useStore'
import { NETWORKS } from '../types'
import { decodeCurrency, formatNumber, shortAddress } from '../utils/format'

export function BalancePanel() {
  const address = useStore((s) => s.address)
  const network = useStore((s) => s.network)
  const { balances, loading, error, refresh } = useBalances({ autoLoad: true })

  return (
    <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Баланс</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{shortAddress(address ?? undefined)}</span>
          <button
            onClick={() => void refresh()}
            className="text-xs text-sky-400 hover:underline"
            title="Обновить"
          >
            ↻
          </button>
        </div>
      </div>

      {loading && <p className="text-sm text-slate-400">Загрузка…</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      {balances?.unfunded && (
        <p className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-300">
          Счёт ещё не активирован. Пополните адрес минимум на резерв базовой ставки
          {network === 'testnet' ? ' (на Testnet можно получить XRP из фонда-крана).' : '.'}
        </p>
      )}

      {balances && !balances.unfunded && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-2">
            <span className="font-medium text-white">XRP</span>
            <span className="text-white">{formatNumber(Number(balances.xrp), 6)}</span>
          </div>
          {balances.lines.length === 0 && (
            <p className="text-xs text-slate-500">Нет issued-токенов.</p>
          )}
          {balances.lines.map((line) => (
            <div
              key={`${line.currency}-${line.issuer}`}
              className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-2 text-sm"
            >
              <span className="text-slate-200">{decodeCurrency(line.currency)}</span>
              <span className="text-slate-300">{formatNumber(Number(line.balance), 4)}</span>
            </div>
          ))}
        </div>
      )}

      <a
        href={`${NETWORKS[network].explorerTx.replace('/transactions', '/accounts')}/${address}`}
        target="_blank"
        rel="noreferrer"
        className="mt-3 block text-xs text-slate-500 hover:text-sky-400"
      >
        Открыть в обозревателе
      </a>
    </div>
  )
}
