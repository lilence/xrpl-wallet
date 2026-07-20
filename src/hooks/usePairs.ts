import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { fetchTradingPairs } from '../services/xrpldata'
import { type TradingPair } from '../types'

/** Fetches trading pairs (sorted by volume) and exposes a live search filter. */
export function usePairs() {
  const network = useStore((s) => s.network)
  const [pairs, setPairs] = useState<TradingPair[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchTradingPairs(network)
      .then((result) => {
        if (cancelled) return
        // Ensure descending trustline order regardless of API guarantees.
        setPairs([...result].sort((a, b) => b.trustlines - a.trustlines))
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Failed to load pairs')
        setPairs([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [network])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return pairs
    return pairs.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.currencyName.toLowerCase().includes(q) ||
        p.issuer.toLowerCase().includes(q) ||
        (p.domain?.toLowerCase().includes(q) ?? false),
    )
  }, [pairs, search])

  return { pairs: filtered, allPairs: pairs, search, setSearch, loading, error }
}
