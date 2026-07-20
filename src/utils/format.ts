import { isValidClassicAddress } from 'xrpl'

/** Decode a hex-encoded string (e.g. the issuer Domain field) to UTF-8. */
export function hexToString(hex?: string): string | undefined {
  if (!hex) return undefined
  try {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '')
    if (clean.length === 0 || clean.length % 2 !== 0) return undefined
    let out = ''
    for (let i = 0; i < clean.length; i += 2) {
      out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16))
    }
    return out
  } catch {
    return undefined
  }
}

/**
 * Decode an XRPL currency code to a human readable name.
 * 3-char ISO codes are returned as-is; 40-char hex codes are decoded.
 */
export function decodeCurrency(code: string): string {
  if (!code) return code
  if (code.length === 3) return code
  if (/^[0-9A-Fa-f]{40}$/.test(code)) {
    const decoded = hexToString(code)
    if (decoded) {
      let trimmed = decoded
      while (trimmed.endsWith('\u0000')) trimmed = trimmed.slice(0, -1)
      return trimmed.trim() || code
    }
  }
  return code
}

/** Round to two decimals as required by the order book. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function shortAddress(addr?: string): string {
  if (!addr) return '—'
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr
}

/** Validate a classic XRPL address (r...) using xrpl's base58check check. */
export function isValidXrplAddress(addr: string): boolean {
  return isValidClassicAddress(addr.trim())
}
