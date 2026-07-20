import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from '../store/useStore'
import { xrplService } from '../services/xrpl'
import { type SubmitResult } from '../types'
import { type TxJson } from '../services/transactions'
import { NETWORKS } from '../types'
import { ConfirmContext, type ConfirmContextValue } from './confirmContext'
import { TxSummary } from './TxSummary'

type ModalState =
  | { kind: 'review'; title: string; tx: TxJson }
  | { kind: 'submitting'; title: string; tx: TxJson }
  | { kind: 'result'; title: string; result: SubmitResult }

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState | null>(null)
  const network = useStore((s) => s.network)
  const resolver = useRef<((r: SubmitResult) => void) | null>(null)

  const finish = useCallback((result: SubmitResult) => {
    resolver.current?.(result)
    resolver.current = null
  }, [])

  const submit = useCallback(
    (tx: TxJson, title: string): Promise<SubmitResult> => {
      // Reject any dangling request before starting a new one.
      finish({ success: false, message: 'Отменено' })
      setModal({ kind: 'review', title, tx })
      return new Promise<SubmitResult>((resolve) => {
        resolver.current = resolve
      })
    },
    [finish],
  )

  const cancel = useCallback(() => {
    setModal(null)
    finish({ success: false, message: 'Отменено пользователем' })
  }, [finish])

  const confirm = useCallback(async () => {
    if (!modal || modal.kind !== 'review') return
    const wallet = useStore.getState().wallet
    if (!wallet) {
      setModal({ kind: 'result', title: modal.title, result: { success: false, message: 'Кошелёк заблокирован.' } })
      return
    }
    setModal({ kind: 'submitting', title: modal.title, tx: modal.tx })
    try {
      const result = await xrplService.signAndSubmit(network, wallet, modal.tx)
      setModal({ kind: 'result', title: modal.title, result })
      finish(result)
    } catch (e) {
      const result: SubmitResult = { success: false, message: errMessage(e) }
      setModal({ kind: 'result', title: modal.title, result })
      finish(result)
    }
  }, [modal, network, finish])

  const closeResult = useCallback(() => setModal(null), [])

  const value = useMemo<ConfirmContextValue>(() => ({ submit }), [submit])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 p-6 shadow-xl ring-1 ring-white/10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Подтверждение — {modal.title}</h2>
              {modal.kind === 'review' && (
                <button className="text-slate-400 hover:text-white" onClick={cancel} aria-label="Закрыть">
                  ✕
                </button>
              )}
            </div>

            {(modal.kind === 'review' || modal.kind === 'submitting') && <TxSummary tx={modal.tx} />}

            {modal.kind === 'review' && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  onClick={cancel}
                  className="rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
                >
                  Отмена
                </button>
                <button
                  onClick={() => void confirm()}
                  className="rounded-lg bg-sky-500 py-2 text-sm font-semibold text-white hover:bg-sky-400"
                >
                  Подписать и отправить
                </button>
              </div>
            )}

            {modal.kind === 'submitting' && (
              <div className="mt-5 flex flex-col items-center gap-3 py-2">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-600 border-t-sky-400" />
                <p className="text-sm text-slate-400">Подписываем локально и отправляем в сеть…</p>
              </div>
            )}

            {modal.kind === 'result' && (
              <div className="flex flex-col gap-4">
                {modal.result.success ? (
                  <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-300">
                    Транзакция подтверждена сетью (tesSUCCESS).
                  </p>
                ) : (
                  <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
                    Не удалось: {modal.result.message ?? modal.result.engineResult ?? 'неизвестная ошибка'}
                  </p>
                )}
                {modal.result.hash && (
                  <a
                    href={`${NETWORKS[network].explorerTx}/${modal.result.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-xs text-sky-400 hover:underline"
                  >
                    {modal.result.hash}
                  </a>
                )}
                <button
                  onClick={closeResult}
                  className="rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
                >
                  Закрыть
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

function errMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Не удалось отправить транзакцию.'
}
