import { createContext, useContext } from 'react'
import { type SubmitResult } from '../types'
import { type TxJson } from '../services/transactions'

export interface ConfirmContextValue {
  /**
   * Show a confirmation dialog for the transaction and, once the user
   * approves, sign it locally and submit it. Resolves with the ledger result.
   */
  submit: (tx: TxJson, title: string) => Promise<SubmitResult>
}

export const ConfirmContext = createContext<ConfirmContextValue | null>(null)

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider')
  return ctx
}
