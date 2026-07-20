import { useMemo, useState } from 'react'
import { createMnemonic, walletFromMnemonic } from '../../services/wallet'
import { encryptMnemonic, saveVault } from '../../crypto/vault'
import { useStore } from '../../store/useStore'

type Step = 'backup' | 'password'

export function CreateWallet({ onBack }: { onBack: () => void }) {
  const unlock = useStore((s) => s.unlock)
  const [mnemonic] = useState(() => createMnemonic(128))
  const [step, setStep] = useState<Step>('backup')
  const [saved, setSaved] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const words = useMemo(() => mnemonic.split(' '), [mnemonic])

  const finish = async () => {
    setError(null)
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
      const wallet = walletFromMnemonic(mnemonic)
      const vault = await encryptMnemonic(mnemonic, password, wallet.classicAddress)
      saveVault(vault)
      unlock(wallet)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось создать кошелёк.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Создание кошелька">
      {step === 'backup' && (
        <>
          <p className="text-sm text-slate-400">
            Это ваша сид-фраза (BIP39). Запишите её в правильном порядке и храните в надёжном месте.
            Любой, кто её знает, получит полный доступ к средствам. Фраза хранится только на этом
            устройстве и нигде не передаётся.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {words.map((word, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm">
                <span className="w-5 shrink-0 text-right text-slate-500">{i + 1}</span>
                <span className="font-medium text-white">{word}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => void navigator.clipboard?.writeText(mnemonic)}
            className="mt-3 text-xs text-sky-400 hover:underline"
          >
            Скопировать фразу
          </button>

          <label className="mt-4 flex items-start gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={saved}
              onChange={(e) => setSaved(e.target.checked)}
              className="mt-0.5"
            />
            Я записал(а) сид-фразу и понимаю, что её нельзя восстановить.
          </label>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <Secondary onClick={onBack}>Назад</Secondary>
            <Primary disabled={!saved} onClick={() => setStep('password')}>
              Далее
            </Primary>
          </div>
        </>
      )}

      {step === 'password' && (
        <>
          <p className="text-sm text-slate-400">
            Задайте пароль для шифрования сид-фразы на этом устройстве. Он потребуется при каждой
            разблокировке кошелька.
          </p>
          <PasswordInput label="Пароль" value={password} onChange={setPassword} />
          <PasswordInput label="Повторите пароль" value={confirm} onChange={setConfirm} />
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Secondary onClick={() => setStep('backup')}>Назад</Secondary>
            <Primary disabled={busy} onClick={() => void finish()}>
              {busy ? 'Создание…' : 'Создать кошелёк'}
            </Primary>
          </div>
        </>
      )}
    </Card>
  )
}

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-lg rounded-2xl bg-slate-900 p-6 shadow-xl ring-1 ring-white/10">
      <h2 className="mb-4 text-xl font-semibold text-white">{title}</h2>
      {children}
    </div>
  )
}

export function PasswordInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <label className="mt-3 block text-xs text-slate-400">
      {label}
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-sky-500"
      />
    </label>
  )
}

export function Primary({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg bg-sky-500 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-50"
    >
      {children}
    </button>
  )
}

export function Secondary({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
    >
      {children}
    </button>
  )
}
