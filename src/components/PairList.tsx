import { usePairs } from '../hooks/usePairs'
import { useStore } from '../store/useStore'
import { PairCard } from './PairCard'

export function PairList() {
  const { pairs, search, setSearch, loading, error } = usePairs()
  const network = useStore((s) => s.network)
  const selectedPair = useStore((s) => s.selectedPair)
  const setSelectedPair = useStore((s) => s.setSelectedPair)

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Торговые пары</h2>
          <p className="text-xs text-slate-500">Сортировка по числу траст-линий</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по паре / issuer / domain…"
          className="w-64 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </div>

      {loading && <p className="text-sm text-slate-400">Загрузка пар…</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!loading && !error && network === 'testnet' && (
        <p className="text-sm text-slate-400">
          Агрегированные данные доступны только для Mainnet.
        </p>
      )}
      {!loading && !error && pairs.length === 0 && network === 'mainnet' && (
        <p className="text-sm text-slate-400">Пары не найдены.</p>
      )}

      <div className="flex flex-col gap-3 overflow-y-auto pr-1">
        {pairs.map((pair) => (
          <PairCard
            key={`${pair.currency}-${pair.issuer}`}
            pair={pair}
            selected={
              selectedPair?.currency === pair.currency && selectedPair?.issuer === pair.issuer
            }
            onSelect={setSelectedPair}
          />
        ))}
      </div>
    </div>
  )
}
