import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { xrplService } from '../services/xrpl'
import { round2 } from '../utils/format'
import { type OrderBookLevel, type TradingPair } from '../types'

const LAST_PRICE_INTERVAL = 10 * 60 * 1000 // 10 minutes

/**
 * Loads both sides of the order book for a pair. The last price (mid of best
 * ask/bid) is refreshed on a 10-minute interval as required by the spec.
 */
export function useOrderBook(pair: TradingPair | null) {
  const network = useStore((s) => s.network)
  const [asks, setAsks] = useState<OrderBookLevel[]>([])
  const [bids, setBids] = useState<OrderBookLevel[]>([])
  const [lastPrice, setLastPrice] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const load = useCallback(async () => {
    if (!pair) {
      setAsks([])
      setBids([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { asks: a, bids: b } = await xrplService.getOrderBook(network, {
        currency: pair.currency,
        issuer: pair.issuer,
      })
      setAsks(a)
      setBids(b)
      return { a, b }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load order book')
      setAsks([])
      setBids([])
    } finally {
      setLoading(false)
    }
  }, [network, pair])

  const computeLastPrice = useCallback((a: OrderBookLevel[], b: OrderBookLevel[]) => {
    const bestAsk = a[0]?.price
    const bestBid = b[0]?.price
    if (bestAsk && bestBid) setLastPrice(round2((bestAsk + bestBid) / 2))
    else if (bestAsk) setLastPrice(bestAsk)
    else if (bestBid) setLastPrice(bestBid)
    else setLastPrice(null)
  }, [])

  useEffect(() => {
    void load().then((res) => {
      if (res) computeLastPrice(res.a, res.b)
    })
  }, [load, computeLastPrice])

  // Refresh order book + last price every 10 minutes.
  useEffect(() => {
    if (!pair) return
    intervalRef.current = setInterval(() => {
      void load().then((res) => {
        if (res) computeLastPrice(res.a, res.b)
      })
    }, LAST_PRICE_INTERVAL)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [pair, load, computeLastPrice])

  return {
    asks: asks.slice(0, 7),
    bids: bids.slice(0, 7),
    lastPrice,
    loading,
    error,
    refresh: load,
  }
}
