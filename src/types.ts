export type NetworkId = 'mainnet' | 'testnet'

export interface NetworkConfig {
  id: NetworkId
  label: string
  endpoint: string
  /** Public explorer base for transaction links. */
  explorerTx: string
}

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  mainnet: {
    id: 'mainnet',
    label: 'Mainnet',
    endpoint: 'wss://xrplcluster.com',
    explorerTx: 'https://livenet.xrpl.org/transactions',
  },
  testnet: {
    id: 'testnet',
    label: 'Testnet',
    endpoint: 'wss://s.altnet.rippletest.net:51233',
    explorerTx: 'https://testnet.xrpl.org/transactions',
  },
}

/** A currency (issued token or native XRP). */
export interface Currency {
  currency: string
  issuer?: string
}

/** One trust line held by the account (from account_lines). */
export interface TrustLine {
  currency: string
  issuer: string
  balance: string
  limit: string
}

/** Aggregated info for a single trading pair (token vs XRP). */
export interface TradingPair {
  /** e.g. "SOLO/XRP" */
  name: string
  currency: string
  currencyName: string
  issuer: string
  /** 24h volume expressed in XRP. */
  volume: number
  trustlines: number
  /** Issuer domain, decoded from hex when read from account_info. */
  domain?: string
  /**
   * XRPLMeta curated trust rating (0–3). 3 = well-known/verified issuer,
   * 0/undefined = unranked. Used to flag likely-reputable (non-scam) tokens.
   */
  trustLevel?: number
  /** Issuer has completed KYC per XRPLMeta. */
  kyc?: boolean
}

export interface Balances {
  xrp: string
  lines: TrustLine[]
  /** true when the account is not yet funded / activated on the ledger. */
  unfunded?: boolean
}

/** A single level of the order book. */
export interface OrderBookLevel {
  price: number
  amount: number
}

/** Result of locally signing and submitting a transaction. */
export interface SubmitResult {
  /** true when the ledger accepted the transaction (tesSUCCESS). */
  success: boolean
  hash?: string
  /** rippled engine result code, e.g. tesSUCCESS / tecUNFUNDED. */
  engineResult?: string
  message?: string
}
