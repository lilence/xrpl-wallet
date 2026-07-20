import { type TxJson } from '../services/transactions'
import { decodeCurrency, formatNumber } from '../utils/format'

/** Human-readable review of a transaction before the user signs it. */
export function TxSummary({ tx }: { tx: TxJson }) {
  return (
    <div className="space-y-2">
      <Row label="Тип" value={txTypeLabel(tx.TransactionType)} />
      {rowsForTx(tx).map((r) => (
        <Row key={r.label} label={r.label} value={r.value} />
      ))}
      <details className="pt-1 text-xs text-slate-500">
        <summary className="cursor-pointer select-none hover:text-slate-300">Показать JSON</summary>
        <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-300">
          {JSON.stringify(tx, null, 2)}
        </pre>
      </details>
    </div>
  )
}

interface SummaryRow {
  label: string
  value: string
}

function rowsForTx(tx: TxJson): SummaryRow[] {
  switch (tx.TransactionType) {
    case 'Payment':
      return paymentRows(tx)
    case 'TrustSet':
      return trustSetRows(tx)
    case 'OfferCreate':
      return offerRows(tx)
    default:
      return []
  }
}

function paymentRows(tx: TxJson): SummaryRow[] {
  const rows: SummaryRow[] = [{ label: 'Получатель', value: String(tx.Destination ?? '—') }]
  const amount = tx.Amount
  if (typeof amount === 'string') {
    rows.push({ label: 'Сумма', value: `${formatNumber(Number(amount) / 1_000_000, 6)} XRP` })
  } else if (isTokenAmount(amount)) {
    rows.push({
      label: 'Сумма',
      value: `${formatNumber(Number(amount.value), 6)} ${decodeCurrency(amount.currency)}`,
    })
    rows.push({ label: 'Эмитент', value: amount.issuer })
  }
  if (tx.DestinationTag !== undefined) rows.push({ label: 'Destination Tag', value: String(tx.DestinationTag) })
  return rows
}

function trustSetRows(tx: TxJson): SummaryRow[] {
  const limit = tx.LimitAmount
  if (!isTokenAmount(limit)) return []
  const removing = Number(limit.value) === 0
  return [
    { label: 'Действие', value: removing ? 'Разорвать линию доверия' : 'Провести линию доверия' },
    { label: 'Токен', value: decodeCurrency(limit.currency) },
    { label: 'Эмитент', value: limit.issuer },
    { label: 'Лимит', value: limit.value },
  ]
}

function offerRows(tx: TxJson): SummaryRow[] {
  const gets = tx.TakerGets
  const pays = tx.TakerPays
  return [
    { label: 'Отдаёте (TakerGets)', value: amountLabel(gets) },
    { label: 'Получаете (TakerPays)', value: amountLabel(pays) },
    { label: 'Тип заявки', value: tx.Flags ? 'Рыночная (Immediate or Cancel)' : 'Лимитная' },
  ]
}

function amountLabel(amount: unknown): string {
  if (typeof amount === 'string') return `${formatNumber(Number(amount) / 1_000_000, 6)} XRP`
  if (isTokenAmount(amount)) return `${formatNumber(Number(amount.value), 6)} ${decodeCurrency(amount.currency)}`
  return '—'
}

interface TokenAmountLike {
  currency: string
  issuer: string
  value: string
}

function isTokenAmount(v: unknown): v is TokenAmountLike {
  return typeof v === 'object' && v !== null && 'currency' in v && 'issuer' in v && 'value' in v
}

function txTypeLabel(type: string): string {
  switch (type) {
    case 'Payment':
      return 'Платёж (Payment)'
    case 'TrustSet':
      return 'Линия доверия (TrustSet)'
    case 'OfferCreate':
      return 'Заявка (OfferCreate)'
    default:
      return type
  }
}

function Row({ label, value }: SummaryRow) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg bg-slate-800 px-3 py-2 text-sm">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="break-all text-right text-white">{value}</span>
    </div>
  )
}
