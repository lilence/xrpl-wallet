import { useStore, type Tab } from '../store/useStore'
import { NETWORKS, type NetworkId } from '../types'
import { shortAddress } from '../utils/format'

export function Header() {
  const network = useStore((s) => s.network)
  const setNetwork = useStore((s) => s.setNetwork)
  const address = useStore((s) => s.address)
  const status = useStore((s) => s.status)
  const lock = useStore((s) => s.lock)
  const tab = useStore((s) => s.tab)
  const setTab = useStore((s) => s.setTab)

  const unlocked = status === 'unlocked'

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-slate-950/80 px-6 py-3">
      <div className="flex items-center gap-6">
        <span className="text-xl font-bold text-white">
          XRPL <span className="text-sky-400">Wallet</span>
        </span>
        {unlocked && (
          <nav className="flex rounded-lg bg-slate-800 p-1 text-sm">
            {(['wallet', 'dex'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  tab === t ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t === 'wallet' ? 'Кошелёк' : 'Биржа'}
              </button>
            ))}
          </nav>
        )}
      </div>

      <div className="flex items-center gap-4">
        <NetworkToggle value={network} onChange={setNetwork} />
        {unlocked && address && (
          <button
            onClick={lock}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            title="Заблокировать кошелёк"
          >
            <span className="font-mono">{shortAddress(address)}</span>
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
              Lock
            </span>
          </button>
        )}
      </div>
    </header>
  )
}

function NetworkToggle({ value, onChange }: { value: NetworkId; onChange: (n: NetworkId) => void }) {
  return (
    <div className="flex rounded-lg bg-slate-800 p-1 text-sm">
      {(Object.keys(NETWORKS) as NetworkId[]).map((id) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`rounded-md px-3 py-1 font-medium transition ${
            value === id ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          {NETWORKS[id].label}
        </button>
      ))}
    </div>
  )
}
