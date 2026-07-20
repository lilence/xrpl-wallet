import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { xrplService } from '../services/xrpl'

// Shared in-flight request so multiple components don't refetch in parallel.
let inFlight: Promise<void> | null = null

/**
 * Reads the connected wallet's XRP + token balances from the store.
 * Pass `{ autoLoad: true }` in exactly one place to drive fetching; other
 * consumers just read `balances` and can call `refresh` after a change.
 */
export function useBalances(options?: { autoLoad?: boolean }) {
  const network = useStore((s) => s.network)
  const address = useStore((s) => s.address)
  const balances = useStore((s) => s.balances)
  const setBalances = useStore((s) => s.setBalances)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!address) {
      setBalances(null)
      return
    }
    if (inFlight) return inFlight
    setLoading(true)
    setError(null)
    inFlight = (async () => {
      try {
        const data = await xrplService.getBalances(network, address)
        setBalances(data)
      } catch (e) {
        if (mounted.current) setError(e instanceof Error ? e.message : 'Failed to load balances')
        setBalances(null)
      } finally {
        if (mounted.current) setLoading(false)
        inFlight = null
      }
    })()
    return inFlight
  }, [address, network, setBalances])

  useEffect(() => {
    if (options?.autoLoad) void refresh()
  }, [options?.autoLoad, refresh])

  return { balances, loading, error, refresh }
}
