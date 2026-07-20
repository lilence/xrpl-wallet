import { PairList } from './PairList'
import { BalancePanel } from './BalancePanel'
import { Terminal } from './Terminal'
import { OrderBook } from './OrderBook'

export function DexView() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <section className="lg:col-span-2 overflow-hidden">
        <PairList />
      </section>
      <aside className="flex flex-col gap-4">
        <BalancePanel />
        <Terminal />
        <OrderBook />
      </aside>
    </div>
  )
}
