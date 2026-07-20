/**
 * Pure transaction builders. `Account`, `Sequence`, `Fee`, etc. are filled in
 * by autofill at submit time, so they are omitted here. The `Currency`-less XRP
 * amounts are expressed in drops.
 */

/** Minimal tx JSON. Account is added by the signer/autofill. */
export type TxJson = Record<string, unknown> & { TransactionType: string }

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
