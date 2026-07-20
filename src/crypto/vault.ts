/**
 * Encrypted, device-local storage for the wallet secret (BIP39 mnemonic).
 *
 * The mnemonic never leaves the browser: it is encrypted with a key derived
 * from the user's password (PBKDF2-SHA256) and sealed with AES-GCM, then kept
 * in localStorage. Only the encrypted blob is persisted — the password and the
 * decrypted mnemonic exist only in memory while the wallet is unlocked.
 */

const STORAGE_KEY = 'xrpl-wallet.vault.v1'
const PBKDF2_ITERATIONS = 250_000
const SALT_BYTES = 16
const IV_BYTES = 12

export interface EncryptedVault {
  /** Format version, for forward compatibility. */
  v: 1
  /** base64 PBKDF2 salt. */
  salt: string
  /** base64 AES-GCM IV. */
  iv: string
  /** base64 AES-GCM ciphertext (mnemonic). */
  data: string
  /** Public classic address, cached so the UI can show it before unlock. */
  address: string
  /** Number of mnemonic words, for display only. */
  words: number
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i)
  return out
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Encrypt the mnemonic with the given password, producing a storable vault. */
export async function encryptMnemonic(
  mnemonic: string,
  password: string,
  address: string,
): Promise<EncryptedVault> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await deriveKey(password, salt)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    new TextEncoder().encode(mnemonic),
  )
  return {
    v: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(ciphertext)),
    address,
    words: mnemonic.trim().split(/\s+/).length,
  }
}

/** Decrypt the vault with the password. Throws if the password is wrong. */
export async function decryptMnemonic(vault: EncryptedVault, password: string): Promise<string> {
  const salt = base64ToBytes(vault.salt)
  const iv = base64ToBytes(vault.iv)
  const key = await deriveKey(password, salt)
  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      base64ToBytes(vault.data) as BufferSource,
    )
    return new TextDecoder().decode(plaintext)
  } catch {
    throw new Error('Неверный пароль.')
  }
}

export function saveVault(vault: EncryptedVault): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vault))
}

export function loadVault(): EncryptedVault | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as EncryptedVault
    if (parsed.v !== 1 || !parsed.data) return null
    return parsed
  } catch {
    return null
  }
}

export function clearVault(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function hasVault(): boolean {
  return loadVault() !== null
}
