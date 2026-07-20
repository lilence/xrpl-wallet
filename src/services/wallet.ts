import { Wallet } from 'xrpl'
import { generateMnemonic, validateMnemonic } from 'bip39'

/**
 * Non-custodial key handling. A BIP39 mnemonic ("seed phrase") is the single
 * source of truth for the account; the XRPL keypair is derived from it with
 * xrpl.js. Nothing here talks to the network — it is pure key derivation.
 */

/** Generate a fresh 12-word (128-bit) BIP39 mnemonic. */
export function createMnemonic(strength: 128 | 256 = 128): string {
  return generateMnemonic(strength)
}

/** Validate a user-supplied mnemonic against the BIP39 wordlist/checksum. */
export function isValidMnemonic(mnemonic: string): boolean {
  return validateMnemonic(normalizeMnemonic(mnemonic))
}

/** Collapse whitespace and lowercase so pasted phrases validate reliably. */
export function normalizeMnemonic(mnemonic: string): string {
  return mnemonic.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Derive the XRPL wallet (keypair + classic address) from a mnemonic. */
export function walletFromMnemonic(mnemonic: string): Wallet {
  return Wallet.fromMnemonic(normalizeMnemonic(mnemonic), { mnemonicEncoding: 'bip39' })
}

/** Derive just the classic address from a mnemonic (no secret retained). */
export function addressFromMnemonic(mnemonic: string): string {
  return walletFromMnemonic(mnemonic).classicAddress
}
