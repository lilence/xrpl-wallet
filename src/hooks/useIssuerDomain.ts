import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import { xrplService } from '../services/xrpl'
import { type NetworkId } from '../types'

// Cache decoded domains per network+issuer to avoid repeat account_info calls.
const cache = new Map<string, string | undefined>()

/** Reads and decodes the issuer's Domain field from account_info. */
export function useIssuerDomain(issuer: string, fallback?: string): string | undefined {
  const network = useStore((s) => s.network)
  const key = `${network}:${issuer}`
  const [domain, setDomain] = useState<string | undefined>(() => cache.get(key) ?? fallback)

  useEffect(() => {
    let cancelled = false
    if (cache.has(key)) {
      setDomain(cache.get(key) ?? fallback)
      return
    }
    void loadDomain(network, issuer).then((d) => {
      cache.set(key, d)
      if (!cancelled) setDomain(d ?? fallback)
    })
    return () => {
      cancelled = true
    }
  }, [network, issuer, key, fallback])

  return domain
}

async function loadDomain(network: NetworkId, issuer: string): Promise<string | undefined> {
  return xrplService.getIssuerDomain(network, issuer)
}
