import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useStore } from '../store/useStore'

export function Receive() {
  const address = useStore((s) => s.address)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!address) return
    await navigator.clipboard?.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
      <h3 className="mb-3 text-sm font-semibold text-white">Получить</h3>
      <p className="mb-3 text-xs text-slate-400">
        Отправляйте XRP или токены на этот адрес. Для токенов сначала должна быть открыта
        соответствующая линия доверия.
      </p>
      {address && (
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-lg bg-white p-3">
            <QRCodeSVG value={address} size={176} />
          </div>
          <code className="break-all rounded-lg bg-slate-800 px-3 py-2 text-center text-xs text-slate-200">
            {address}
          </code>
          <button
            onClick={() => void copy()}
            className="w-full rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            {copied ? 'Скопировано!' : 'Скопировать адрес'}
          </button>
        </div>
      )}
    </div>
  )
}
