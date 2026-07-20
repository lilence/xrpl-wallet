import { useState } from 'react'
import { decryptMnemonic, loadVault } from '../../crypto/vault'
import { walletFromMnemonic } from '../../services/wallet'
import { useStore } from '../../store/useStore'
import { shortAddress } from '../../utils/format'
import { Card, PasswordInput, Primary, Secondary } from './CreateWallet'

export function UnlockWallet() {
  const unlock = useStore((s) => s.unlock)
  const removeWallet = useStore((s) => s.removeWallet)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const vault = loadVault()

  const doUnlock = async () => {
    setError(null)
    if (!vault) return
    setBusy(true)
    try {
      const mnemonic = await decryptMnemonic(vault, password)
      unlock(walletFromMnemonic(mnemonic))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось разблокировать.')
    } finally {
      setBusy(false)
    }
  }

  const confirmRemove = () => {
    if (window.confirm('Удалить кошелёк с этого устройства? Без сид-фразы восстановить его будет невозможно.')) {
      removeWallet()
    }
  }

  return (
    <Card title="Разблокировка кошелька">
      <p className="text-sm text-slate-400">
        Счёт{' '}
        <span className="font-mono text-slate-200" title={vault?.address}>
          {shortAddress(vault?.address ?? undefined)}
        </span>
        . Введите пароль, чтобы расшифровать сид-фразу.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void doUnlock()
        }}
      >
        <PasswordInput label="Пароль" value={password} onChange={setPassword} />
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Secondary onClick={confirmRemove}>Удалить кошелёк</Secondary>
          <Primary disabled={busy} onClick={() => void doUnlock()}>
            {busy ? 'Разблокировка…' : 'Разблокировать'}
          </Primary>
        </div>
      </form>
    </Card>
  )
}
