import { useMemo } from 'react'
import { ArrowRight, ExternalLink, RefreshCw } from 'lucide-react'
import type { HighwayConditionsState } from '../hooks/useHighwayConditions'
import type {
  HighwayAlertSeverity,
  HighwayRouteCondition,
  HighwayRouteStatus,
} from '../types/highway'

type HighwayConditionsPanelProps = {
  state: HighwayConditionsState
  onJumpToRouteCameras?: (routeNumber: '80' | '50') => void
}

const statusLabelMap: Record<HighwayRouteStatus, string> = {
  open: 'Open',
  restricted: 'Restricted',
  closed: 'Closed',
  unknown: 'Unavailable',
}

function cleanCaltransMessage(message: string) {
  return message.replace(/^\*{1,2}\s*/, '').trim()
}

function summarizeDirection(route: HighwayRouteCondition, severity: HighwayAlertSeverity) {
  const directions = new Set(
    route.alerts
      .filter((alert) => alert.severity === severity)
      .map((alert) => alert.direction)
      .filter((direction) => direction !== null),
  )

  if (directions.has('both')) {
    return 'both directions'
  }

  const hasEastbound = directions.has('eastbound')
  const hasWestbound = directions.has('westbound')
  if (hasEastbound && hasWestbound) {
    return 'both directions'
  }

  if (hasEastbound) {
    return 'eastbound'
  }

  if (hasWestbound) {
    return 'westbound'
  }

  return null
}

function summarizeLocation(route: HighwayRouteCondition, severity: HighwayAlertSeverity) {
  const firstLocation = route.alerts.find((alert) => alert.severity === severity)?.location
  if (!firstLocation) {
    return null
  }

  return firstLocation.replace(/^\b(from|at|in)\b\s+/i, '')
}

function summarizeRoute(route: HighwayRouteCondition) {
  if (route.status === 'unknown') {
    return `${route.routeLabel} status unavailable`
  }

  if (route.status === 'open') {
    return `${route.routeLabel} open`
  }

  if (route.status === 'closed') {
    const directionSummary = summarizeDirection(route, 'closure')
    const locationSummary = summarizeLocation(route, 'closure')
    const directionText = directionSummary ? ` ${directionSummary}` : ''
    const locationText = locationSummary ? ` at ${locationSummary}` : ''
    return `${route.routeLabel} closed${directionText}${locationText}`
  }

  const directionSummary = summarizeDirection(route, 'restriction')
  const locationSummary = summarizeLocation(route, 'restriction')
  const directionText = directionSummary ? ` ${directionSummary}` : ''
  const locationText = locationSummary ? ` at ${locationSummary}` : ''
  return `${route.routeLabel} restricted${directionText}${locationText}`
}

function formatFetchedAt(isoDateTime: string | null) {
  if (!isoDateTime) {
    return 'never'
  }

  const parsed = new Date(isoDateTime)
  if (Number.isNaN(parsed.getTime())) {
    return 'unknown'
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed)
}

function getStatusTone(status: HighwayRouteStatus) {
  if (status === 'closed') {
    return {
      badgeClassName: 'border-rose-400/40 bg-rose-500/15 text-rose-100',
      borderClassName: 'border-rose-400/35',
      dotClassName: 'bg-rose-400',
    }
  }

  if (status === 'restricted') {
    return {
      badgeClassName: 'border-amber-400/40 bg-amber-500/15 text-amber-100',
      borderClassName: 'border-amber-400/35',
      dotClassName: 'bg-amber-400',
    }
  }

  if (status === 'open') {
    return {
      badgeClassName: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100',
      borderClassName: 'border-emerald-400/30',
      dotClassName: 'bg-emerald-400',
    }
  }

  return {
    badgeClassName: 'border-white/15 bg-white/8 text-slate-300',
    borderClassName: 'border-white/12',
    dotClassName: 'bg-slate-400',
  }
}

function routeSummary(route: HighwayRouteCondition) {
  if (route.status === 'open') {
    return 'No active closure or chain restriction listed by Caltrans.'
  }

  if (route.status === 'unknown') {
    return 'Live Caltrans status could not be fetched right now.'
  }

  const closureCount = route.alerts.filter((alert) => alert.severity === 'closure').length
  const restrictionCount = route.alerts.filter((alert) => alert.severity === 'restriction').length

  return `${closureCount} closure${closureCount === 1 ? '' : 's'}, ${restrictionCount} restriction${restrictionCount === 1 ? '' : 's'}`
}

export function HighwayConditionsPanel({
  state,
  onJumpToRouteCameras,
}: HighwayConditionsPanelProps) {
  const { snapshot, routes, isLoading, isRefreshing, fetchError, refreshNow } = state

  const lastFetchedAt = useMemo(() => formatFetchedAt(snapshot?.fetchedAt ?? null), [snapshot])
  const headlineSummary = useMemo(() => {
    if (routes.length === 0) {
      return 'Loading Caltrans route summary…'
    }
    return routes.map((route) => summarizeRoute(route)).join('  ·  ')
  }, [routes])

  return (
    <section aria-label="Caltrans highway conditions" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
            Caltrans Highway Watch
          </p>
          <p className="mt-0.5 text-sm font-medium text-slate-100">{headlineSummary}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            Updated {lastFetchedAt}
          </span>
          <button
            type="button"
            onClick={refreshNow}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#172033] px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {fetchError ? (
        <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
          {fetchError}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[0, 1].map((skeleton) => (
            <div
              key={skeleton}
              className="h-48 rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] p-4"
            >
              <div className="h-5 w-24 rounded bg-white/8" />
              <div className="mt-3 h-4 w-48 rounded bg-white/6" />
              <div className="mt-6 h-16 w-full rounded bg-white/5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {routes.map((route) => {
            const statusTone = getStatusTone(route.status)
            return (
              <article
                key={route.routeNumber}
                className={`flex flex-col justify-between rounded-xl border bg-[#111827] p-4 ${statusTone.borderClassName}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-50" translate="no">
                        {route.routeLabel}
                      </h2>
                      <p className="text-xs text-slate-400">{route.corridorLabel}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide ${statusTone.badgeClassName}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusTone.dotClassName}`}
                        aria-hidden="true"
                      />
                      {statusLabelMap[route.status]}
                    </span>
                  </div>

                  <p className="mt-2.5 font-mono text-[11px] text-slate-400">
                    Caltrans report:{' '}
                    <span className="text-slate-200">{route.reportedAt ?? 'not available'}</span>
                  </p>

                  <p className="mt-2 text-sm text-slate-200">{routeSummary(route)}</p>

                  {route.alerts.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {route.alerts.slice(0, 6).map((alert) => (
                        <li
                          key={alert.id}
                          className="rounded-lg border border-white/8 bg-[#0b101a] p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                                alert.severity === 'closure'
                                  ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/35'
                                  : 'bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/35'
                              }`}
                            >
                              {alert.severity === 'closure' ? 'Closure' : 'Restriction'}
                            </span>
                            {alert.location ? (
                              <span className="text-xs font-medium text-slate-300">
                                {alert.location}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300">
                            {cleanCaltransMessage(alert.message)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {route.fetchError ? (
                    <p className="mt-3 text-xs text-rose-300">
                      Route fetch failed: {route.fetchError}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
                  <a
                    href={route.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                  >
                    <span>Official Caltrans feed</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>

                  {onJumpToRouteCameras ? (
                    <button
                      type="button"
                      onClick={() => onJumpToRouteCameras(route.routeNumber)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                    >
                      <span>
                        {route.routeNumber === '80' ? 'View I-80 cameras' : 'View traffic cameras'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <p className="text-xs text-slate-500">
        Source: California Department of Transportation road condition feed (refreshed every 2
        minutes).
      </p>
    </section>
  )
}
