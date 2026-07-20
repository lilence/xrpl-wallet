import { useState } from 'react'
import { isValidMnemonic, walletFromMnemonic } from '../../services/wallet'
import { encryptMnemonic, saveVault } from '../../crypto/vault'
import { useStore } from '../../store/useStore'
import { Card, PasswordInput, Primary, Secondary } from './CreateWallet'

export function ImportWallet({ onBack }: { onBack: () => void }) {
  const unlock = useStore((s) => s.unlock)
  const [phrase, setPhrase] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const finish = async () => {
    setError(null)
    if (!isValidMnemonic(phrase)) {
      setError('Некорректная сид-фраза BIP39. Проверьте слова и их порядок.')
      return
    }
    if (password.length < 8) {
      setError('Пароль должен содержать не менее 8 символов.')
      return
    }
    if (password !== confirm) {
      setError('Пароли не совпадают.')
      return
    }
    setBusy(true)
    try {
      const wallet = walletFromMnemonic(phrase)
      const vault = await encryptMnemonic(phrase, password, wallet.classicAddress)
      saveVault(vault)
      unlock(wallet)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось импортировать кошелёк.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Импорт кошелька">
      <p className="text-sm text-slate-400">
        Введите сид-фразу BIP39 (обычно 12 или 24 слова через пробел). Она будет зашифрована паролем
        и сохранена только на этом устройстве.
      </p>
      <label className="mt-4 block text-xs text-slate-400">
        Сид-фраза
        <textarea
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          rows={3}
          placeholder="word1 word2 word3 …"
          className="mt-1 w-full resize-none rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
        />
      </label>
      <PasswordInput label="Пароль" value={password} onChange={setPassword} />
      <PasswordInput label="Повторите пароль" value={confirm} onChange={setConfirm} />
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Secondary onClick={onBack}>Назад</Secondary>
        <Primary disabled={busy} onClick={() => void finish()}>
          {busy ? 'Импорт…' : 'Импортировать'}
        </Primary>
      </div>
    </Card>
  )
}
