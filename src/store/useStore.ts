import { create } from 'zustand'
import { Wallet } from 'xrpl'
import { type Balances, type NetworkId, type TradingPair } from '../types'
import { xrplService } from '../services/xrpl'
import { clearVault, loadVault } from '../crypto/vault'

/** Which top-level screen the app shows. */
export type WalletStatus = 'onboarding' | 'locked' | 'unlocked'
export type Tab = 'wallet' | 'dex'

interface AppState {
  network: NetworkId
  status: WalletStatus
  /** Classic address of the active account (known even while locked). */
  address: string | null
  /** In-memory signer; present only while unlocked. Never persisted. */
  wallet: Wallet | null
  balances: Balances | null
  selectedPair: TradingPair | null
  tab: Tab

  setNetwork: (network: NetworkId) => void
  /** Called after a mnemonic is unlocked/created/imported. */
  unlock: (wallet: Wallet) => void
  /** Forget the in-memory secret but keep the encrypted vault on disk. */
  lock: () => void
  /** Wipe the vault entirely and return to onboarding. */
  removeWallet: () => void
  setBalances: (balances: Balances | null) => void
  setSelectedPair: (pair: TradingPair | null) => void
  setTab: (tab: Tab) => void
}

function initialStatus(): { status: WalletStatus; address: string | null } {
  const vault = loadVault()
  return vault ? { status: 'locked', address: vault.address } : { status: 'onboarding', address: null }
}

const { status, address } = initialStatus()

export const useStore = create<AppState>((set) => ({
  network: 'mainnet',
  status,
  address,
  wallet: null,
  balances: null,
  selectedPair: null,
  tab: 'wallet',

  setNetwork: (network) => {
    // Reconnect the xrpl client to the new endpoint and drop stale data.
    void xrplService.disconnect()
    set({ network, balances: null, selectedPair: null })
  },
  unlock: (wallet) => set({ wallet, address: wallet.classicAddress, status: 'unlocked' }),
  lock: () => set({ wallet: null, status: 'locked', balances: null }),
  removeWallet: () => {
    clearVault()
    set({ wallet: null, address: null, status: 'onboarding', balances: null, selectedPair: null, tab: 'wallet' })
  },
  setBalances: (balances) => set({ balances }),
  setSelectedPair: (selectedPair) => set({ selectedPair }),
  setTab: (tab) => set({ tab }),
}))
