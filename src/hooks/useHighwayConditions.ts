import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchHighwayConditions } from '../data/highwayConditions'
import type { HighwayConditionsSnapshot, HighwayRouteCondition } from '../types/highway'

const refreshIntervalMs = 120000

export type HighwayConditionsState = {
  snapshot: HighwayConditionsSnapshot | null
  routes: HighwayRouteCondition[]
  isLoading: boolean
  isRefreshing: boolean
  fetchError: string | null
  refreshNow: () => void
}

export function useHighwayConditions(): HighwayConditionsState {
  const [snapshot, setSnapshot] = useState<HighwayConditionsSnapshot | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const hasSnapshotRef = useRef(false)

  const refreshData = useCallback(async (options?: { signal?: AbortSignal }) => {
    const hasExistingData = hasSnapshotRef.current
    if (hasExistingData) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    try {
      const nextSnapshot = await fetchHighwayConditions({
        signal: options?.signal,
      })
      setSnapshot(nextSnapshot)
      hasSnapshotRef.current = true
      setFetchError(null)
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      const errorMessage =
        error instanceof Error ? error.message : 'Unable to fetch Caltrans road conditions.'
      setFetchError(errorMessage)
    } finally {
      if (hasExistingData) {
        setIsRefreshing(false)
      } else {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void refreshData({ signal: controller.signal })

    const intervalId = window.setInterval(() => {
      void refreshData()
    }, refreshIntervalMs)

    return () => {
      controller.abort()
      window.clearInterval(intervalId)
    }
  }, [refreshData])

  const routes = useMemo(() => snapshot?.routes ?? [], [snapshot])

  const refreshNow = useCallback(() => {
    void refreshData()
  }, [refreshData])

  return {
    snapshot,
    routes,
    isLoading,
    isRefreshing,
    fetchError,
    refreshNow,
  }
}
