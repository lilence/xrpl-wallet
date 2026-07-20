import { Client, Wallet, type BookOffer, type SubmittableTransaction } from 'xrpl'
import {
  NETWORKS,
  type Balances,
  type Currency,
  type NetworkId,
  type OrderBookLevel,
  type SubmitResult,
  type TrustLine,
} from '../types'
import { hexToString, round2 } from '../utils/format'

/**
 * Singleton wrapper around xrpl.Client that transparently (re)connects when the
 * active network changes. All rippled requests go through this manager. Unlike
 * a custodial DEX front-end, this app signs transactions locally with a
 * {@link Wallet} derived from the on-device mnemonic and submits the tx_blob.
 */
class XrplService {
  private client: Client | null = null
  private currentEndpoint: string | null = null
  private connecting: Promise<Client> | null = null

  async getClient(network: NetworkId): Promise<Client> {
    const endpoint = NETWORKS[network].endpoint
    if (this.client && this.client.isConnected() && this.currentEndpoint === endpoint) {
      return this.client
    }
    if (this.currentEndpoint !== endpoint) {
      await this.disconnect()
    }
    if (this.connecting) return this.connecting

    this.connecting = (async () => {
      const client = new Client(endpoint)
      await client.connect()
      this.client = client
      this.currentEndpoint = endpoint
      this.connecting = null
      return client
    })()
    return this.connecting
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.disconnect()
      } catch {
        // ignore disconnect errors
      }
    }
    this.client = null
    this.currentEndpoint = null
  }

  /** account_info + account_lines for the given address. */
  async getBalances(network: NetworkId, address: string): Promise<Balances> {
    const client = await this.getClient(network)
    try {
      const [info, lines] = await Promise.all([
        client.request({ command: 'account_info', account: address, ledger_index: 'validated' }),
        client.request({ command: 'account_lines', account: address, ledger_index: 'validated' }),
      ])
      const xrpDrops = info.result.account_data.Balance
      const trustLines: TrustLine[] = lines.result.lines.map((l) => ({
        currency: l.currency,
        issuer: l.account,
        balance: l.balance,
        limit: l.limit,
      }))
      return { xrp: dropsToXrp(xrpDrops), lines: trustLines }
    } catch (e) {
      // A brand-new address is not on the ledger until it receives its reserve.
      if (isAccountNotFound(e)) {
        return { xrp: '0', lines: [], unfunded: true }
      }
      throw e
    }
  }

  /**
   * Autofill (sequence, fee, last ledger), sign locally with the wallet and
   * submit, waiting for validation. The Account field is forced to the wallet
   * address so a caller can never sign for someone else.
   */
  async signAndSubmit(
    network: NetworkId,
    wallet: Wallet,
    tx: Record<string, unknown> & { TransactionType: string },
  ): Promise<SubmitResult> {
    const client = await this.getClient(network)
    const prepared = await client.autofill({
      ...tx,
      Account: wallet.classicAddress,
    } as unknown as SubmittableTransaction)
    const signed = wallet.sign(prepared)
    const res = await client.submitAndWait(signed.tx_blob)
    const meta = res.result.meta
    const engineResult =
      typeof meta === 'object' && meta !== null ? meta.TransactionResult : undefined
    return {
      success: engineResult === 'tesSUCCESS',
      hash: res.result.hash,
      engineResult,
      message: engineResult && engineResult !== 'tesSUCCESS' ? engineResult : undefined,
    }
  }

  /** Read the issuer's Domain field (hex) from account_info and decode it. */
  async getIssuerDomain(network: NetworkId, issuer: string): Promise<string | undefined> {
    try {
      const client = await this.getClient(network)
      const info = await client.request({
        command: 'account_info',
        account: issuer,
        ledger_index: 'validated',
      })
      return hexToString(info.result.account_data.Domain)
    } catch {
      return undefined
    }
  }

  /**
   * Fetch both sides of the order book for token/XRP and return normalised
   * price/amount levels (price = XRP per token), rounded to 0.01.
   */
  async getOrderBook(
    network: NetworkId,
    token: Currency,
  ): Promise<{ asks: OrderBookLevel[]; bids: OrderBookLevel[] }> {
    const client = await this.getClient(network)
    const xrp = { currency: 'XRP' }
    const tokenAmount = { currency: token.currency, issuer: token.issuer! }

    const [asksRes, bidsRes] = await Promise.all([
      client.request({ command: 'book_offers', taker_gets: tokenAmount, taker_pays: xrp, limit: 30 }),
      client.request({ command: 'book_offers', taker_gets: xrp, taker_pays: tokenAmount, limit: 30 }),
    ])

    const asks = normaliseOffers(asksRes.result.offers, 'ask')
    const bids = normaliseOffers(bidsRes.result.offers, 'bid')
    return { asks, bids }
  }
}

function isAccountNotFound(e: unknown): boolean {
  if (typeof e !== 'object' || e === null) return false
  const data = (e as { data?: { error?: string } }).data
  const message = (e as { message?: string }).message ?? ''
  return data?.error === 'actNotFound' || message.includes('actNotFound') || message.includes('Account not found')
}

function amountValue(amount: BookOffer['TakerGets']): number {
  if (typeof amount === 'string') return Number(amount) / 1_000_000 // drops -> XRP
  return Number(amount.value)
}

/**
 * Convert raw offers into { price (XRP/token), amount (token) } levels, then
 * aggregate offers that round to the same price (0.01) by summing their amounts.
 */
function normaliseOffers(offers: BookOffer[], side: 'ask' | 'bid'): OrderBookLevel[] {
  const byPrice = new Map<number, number>()
  for (const o of offers) {
    const gets = amountValue(o.TakerGets)
    const pays = amountValue(o.TakerPays)
    const amount = side === 'ask' ? gets : pays // token
    const rawPrice = amount > 0 ? (side === 'ask' ? pays / amount : gets / amount) : 0
    const price = round2(rawPrice)
    const roundedAmount = round2(amount)
    if (price <= 0 || roundedAmount <= 0) continue
    byPrice.set(price, round2((byPrice.get(price) ?? 0) + roundedAmount))
  }

  const levels: OrderBookLevel[] = [...byPrice.entries()].map(([price, amount]) => ({
    price,
    amount,
  }))
  levels.sort((a, b) => (side === 'ask' ? a.price - b.price : b.price - a.price))
  return levels
}

export function dropsToXrp(drops: string | number): string {
  return (Number(drops) / 1_000_000).toString()
}

export const xrplService = new XrplService()
