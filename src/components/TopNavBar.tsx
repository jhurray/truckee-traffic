import { useState } from 'react'
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs'
import {
  Check,
  Grid2x2,
  LayoutGrid,
  Link2,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  MountainSnow,
  Signpost,
} from 'lucide-react'
import type { HighwayRouteCondition, HighwayRouteStatus } from '../types/highway'

export type ViewMode = 'streams' | 'roads' | 'skiing' | 'map' | 'monitor' | 'highways'

type TopNavBarProps = {
  viewMode: ViewMode
  onViewModeChange: (viewMode: ViewMode) => void
  liveCount: number
  activeStreamCount: number
  monitorCount: number
  routes: HighwayRouteCondition[]
  isHighwaysLoading: boolean
  monitorShareUrl: string
  isMonitorFullscreen: boolean
  onToggleMonitorFullscreen: () => void
}

type NavTabValue = Exclude<ViewMode, 'skiing'>

const navItems: Array<{ value: NavTabValue; label: string; Icon: typeof LayoutGrid }> = [
  { value: 'streams', label: 'Streams', Icon: LayoutGrid },
  { value: 'roads', label: 'Roads & Ski', Icon: MountainSnow },
  { value: 'map', label: 'Map', Icon: MapIcon },
  { value: 'monitor', label: 'Monitor', Icon: Grid2x2 },
  { value: 'highways', label: 'Highways', Icon: Signpost },
]

function getRoutePillTone(status: HighwayRouteStatus) {
  if (status === 'closed') {
    return {
      dot: 'bg-rose-400',
      pill: 'border-rose-400/35 bg-rose-500/15 text-rose-100 hover:border-rose-300/60',
      label: 'Closed',
    }
  }

  if (status === 'restricted') {
    return {
      dot: 'bg-amber-400',
      pill: 'border-amber-400/35 bg-amber-500/15 text-amber-100 hover:border-amber-300/60',
      label: 'Restricted',
    }
  }

  if (status === 'open') {
    return {
      dot: 'bg-emerald-400',
      pill: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100 hover:border-emerald-300/50',
      label: 'Open',
    }
  }

  return {
    dot: 'bg-slate-400',
    pill: 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25',
    label: 'Status n/a',
  }
}

export function TopNavBar({
  viewMode,
  onViewModeChange,
  liveCount,
  activeStreamCount,
  monitorCount,
  routes,
  isHighwaysLoading,
  monitorShareUrl,
  isMonitorFullscreen,
  onToggleMonitorFullscreen,
}: TopNavBarProps) {
  const [copiedLink, setCopiedLink] = useState(false)

  const handleCopyMonitorLink = async () => {
    try {
      await navigator.clipboard.writeText(monitorShareUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      window.location.hash = '#monitor'
    }
  }

  const displayRoutes: Array<{
    routeNumber: string
    routeLabel: string
    status: HighwayRouteStatus
  }> =
    routes.length > 0
      ? routes
      : [
          { routeNumber: '80', routeLabel: 'I-80', status: 'unknown' },
          { routeNumber: '50', routeLabel: 'US-50', status: 'unknown' },
        ]

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border-subtle)] bg-[#090d14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-2 px-3 py-2 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-2.5">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => onViewModeChange('streams')}
              className="flex items-center gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sky-400/30 bg-sky-500/15 text-sky-300"
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                  <path d="M3 19l6.5-10 4 5.5 3-4.5L21 19H3z" />
                  <circle cx="17.5" cy="6.5" r="2" className="fill-emerald-400" />
                </svg>
              </span>
              <span className="truncate text-[15px] font-semibold tracking-tight text-slate-50" translate="no">
                Truckee Traffic
              </span>
            </button>

            <div
              className="flex items-center gap-1.5"
              aria-label="Live Caltrans highway status"
              aria-live="polite"
            >
              {displayRoutes.map((route) => {
                const tone = getRoutePillTone(route.status)
                const statusText = isHighwaysLoading ? '…' : tone.label
                return (
                  <button
                    key={route.routeNumber}
                    type="button"
                    onClick={() => onViewModeChange('highways')}
                    title={`${route.routeLabel}: ${isHighwaysLoading ? 'Checking Caltrans…' : tone.label} — open Highways view`}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${tone.pill}`}
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden="true" />
                    <span className="font-semibold" translate="no">
                      {route.routeLabel}
                    </span>
                    <span className="hidden opacity-85 sm:inline">{statusText}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <span className="font-mono text-[11px] tabular-nums text-slate-400">
              {viewMode === 'monitor'
                ? `${monitorCount} wall`
                : activeStreamCount > 0
                  ? `${activeStreamCount} live`
                  : `${liveCount} ready`}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Tabs
            value={viewMode === 'skiing' ? 'roads' : viewMode}
            onValueChange={(nextValue) => {
              if (nextValue) {
                onViewModeChange(nextValue)
              }
            }}
            className="w-full lg:w-auto"
          >
            <TabsList
              aria-label="Dashboard views"
              className="flex w-full rounded-lg border border-white/10 bg-[#111827] p-0.5 lg:inline-flex lg:w-auto"
            >
              {navItems.map(({ value, label, Icon }) => (
                <TabsTab
                  key={value}
                  value={value}
                  className="inline-flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 data-selected:bg-sky-500/20 data-selected:text-sky-100 data-selected:ring-1 data-selected:ring-sky-400/40 sm:px-3 sm:text-[13px]"
                >
                  <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
                  <span>{label}</span>
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {viewMode === 'monitor' ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-emerald-200">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                  {monitorCount} streaming
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyMonitorLink()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-[#172033] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>Share</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleMonitorFullscreen}
                  className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/35 bg-sky-500/15 px-2.5 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:border-sky-300/60 hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  {isMonitorFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Exit fullscreen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Fullscreen</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#111827] px-2.5 py-1 font-mono text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                  {liveCount} live
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  /
                </span>
                <span
                  className={
                    activeStreamCount > 0 ? 'font-medium text-emerald-300' : 'text-slate-400'
                  }
                >
                  {activeStreamCount} streaming
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
