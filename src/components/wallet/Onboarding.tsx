import { useState } from 'react'
import { CreateWallet, Card } from './CreateWallet'
import { ImportWallet } from './ImportWallet'

type View = 'choose' | 'create' | 'import'

export function Onboarding() {
  const [view, setView] = useState<View>('choose')

  if (view === 'create') return <CreateWallet onBack={() => setView('choose')} />
  if (view === 'import') return <ImportWallet onBack={() => setView('choose')} />

  return (
    <Card title="XRPL Wallet">
      <p className="text-sm text-slate-400">
        Некастодиальный кошелёк для XRP Ledger. Ключи генерируются и хранятся только на вашем
        устройстве — приложение не имеет доступа к вашим средствам.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <Choice
          title="Создать новый кошелёк"
          desc="Сгенерировать новую сид-фразу (BIP39)"
          onClick={() => setView('create')}
        />
        <Choice
          title="Импортировать кошелёк"
          desc="Восстановить по существующей сид-фразе"
          onClick={() => setView('import')}
        />
      </div>
    </Card>
  )
}

function Choice({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-start rounded-xl bg-slate-800 px-4 py-3 text-left transition hover:bg-slate-700"
    >
      <span className="font-semibold text-white">{title}</span>
      <span className="text-xs text-slate-400">{desc}</span>
    </button>
  )
}
