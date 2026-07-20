import { useStore } from './store/useStore'
import { Header } from './components/Header'
import { ConfirmProvider } from './components/ConfirmProvider'
import { Onboarding } from './components/wallet/Onboarding'
import { UnlockWallet } from './components/wallet/UnlockWallet'
import { WalletView } from './components/WalletView'
import { DexView } from './components/DexView'

export default function App() {
  const status = useStore((s) => s.status)
  const tab = useStore((s) => s.tab)

  return (
    <div className="flex h-full min-h-screen flex-col">
      <Header />
      {status === 'unlocked' ? (
        <ConfirmProvider>
          <main className="flex-1 p-4">{tab === 'wallet' ? <WalletView /> : <DexView />}</main>
        </ConfirmProvider>
      ) : (
        <main className="flex flex-1 items-center justify-center p-4">
          {status === 'onboarding' ? <Onboarding /> : <UnlockWallet />}
        </main>
      )}
    </div>
  )
}
