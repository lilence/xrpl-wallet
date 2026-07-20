/**
 * Pure transaction builders. `Account`, `Sequence`, `Fee`, etc. are filled in
 * by autofill at submit time, so they are omitted here. The `Currency`-less XRP
 * amounts are expressed in drops.
 */

import { type OrderBookLevel } from '../types'

/** Minimal tx JSON. Account is added by the signer/autofill. */
export type TxJson = Record<string, unknown> & { TransactionType: string }

/** Default price tolerance for market orders (5%). */
export const MARKET_SLIPPAGE = 0.05

// OfferCreate flags (see xrpl.js OfferCreateFlags).
export const TF_IMMEDIATE_OR_CANCEL = 0x00020000
export const TF_FILL_OR_KILL = 0x00040000

export function xrpToDrops(xrp: string | number): string {
  return Math.round(Number(xrp) * 1_000_000).toString()
}

export interface TokenAmount {
  currency: string
  issuer: string
  value: string
}

/**
 * Build a Payment. When `token` is provided the payment sends that issued
 * token, otherwise it sends native XRP (`amountXrp`).
 */
export function buildPayment(params: {
  destination: string
  destinationTag?: number
  amountXrp?: string
  token?: TokenAmount
}): TxJson {
  const { destination, destinationTag, amountXrp, token } = params
  const tx: TxJson = {
    TransactionType: 'Payment',
    Destination: destination,
    Amount: token ? { currency: token.currency, issuer: token.issuer, value: token.value } : xrpToDrops(amountXrp ?? '0'),
  }
  if (destinationTag !== undefined && !Number.isNaN(destinationTag)) {
    tx.DestinationTag = destinationTag
  }
  return tx
}

/**
 * Build a TrustSet transaction. A limit of 0 removes (unsets) the trust line.
 */
export function buildTrustSet(currency: string, issuer: string, limit: string | number): TxJson {
  return {
    TransactionType: 'TrustSet',
    LimitAmount: {
      currency,
      issuer,
      value: String(limit),
    },
  }
}

export interface OfferParams {
  side: 'buy' | 'sell'
  /** Token amount ("Количество"). */
  amount: string
  /** XRP total ("Сумма"). */
  total: string
  currency: string
  issuer: string
  type: 'limit' | 'market'
}

/**
 * Build an OfferCreate for token/XRP.
 *  - buy:  creator receives token, gives XRP  -> TakerGets = XRP, TakerPays = token
 *  - sell: creator gives token, receives XRP  -> TakerGets = token, TakerPays = XRP
 * Market orders use tfImmediateOrCancel so they never rest on the book.
 */
export function buildOfferCreate({ side, amount, total, currency, issuer, type }: OfferParams): TxJson {
  const token = { currency, issuer, value: amount }
  const xrp = xrpToDrops(total)

  const tx: TxJson = {
    TransactionType: 'OfferCreate',
    ...(side === 'buy' ? { TakerGets: xrp, TakerPays: token } : { TakerGets: token, TakerPays: xrp }),
  }

  if (type === 'market') {
    tx.Flags = TF_IMMEDIATE_OR_CANCEL
  }
  return tx
}

export interface MarketEstimate {
  /** Token amount that can be filled from the visible book. */
  fillable: number
  /** XRP total for the fillable amount at book prices. */
  total: number
  /** Volume-weighted average price (XRP per token). */
  avgPrice: number
  /** true when the visible book cannot fully fill the requested amount. */
  partial: boolean
}

/**
 * Walk one side of the order book to estimate the XRP total for a market order
 * of `amount` tokens. Consumes bids when selling and asks when buying; `levels`
 * must be sorted best-first (bids desc, asks asc), as returned by the service.
 */
export function estimateMarketOrder(levels: OrderBookLevel[], amount: number): MarketEstimate {
  let remaining = amount
  let total = 0
  for (const lvl of levels) {
    if (remaining <= 0) break
    const take = Math.min(remaining, lvl.amount)
    total += take * lvl.price
    remaining -= take
  }
  const fillable = amount - Math.max(remaining, 0)
  return {
    fillable,
    total,
    avgPrice: fillable > 0 ? total / fillable : 0,
    partial: remaining > 1e-9,
  }
}
