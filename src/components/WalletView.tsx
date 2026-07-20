import { BalancePanel } from './BalancePanel'
import { Send } from './Send'
import { Receive } from './Receive'
import { TrustLines } from './TrustLines'

export function WalletView() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4">
        <BalancePanel />
        <Receive />
      </div>
      <Send />
      <TrustLines />
    </div>
  )
}
