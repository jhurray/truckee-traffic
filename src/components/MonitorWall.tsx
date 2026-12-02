import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react'
import type { Camera } from '../data/cameraModel'
import { useCameraStream } from '../hooks/useCameraStream'
import type { StreamRuntimeStatus } from '../types/stream'

type MonitorWallProps = {
  cameras: Camera[]
  wallRef?: RefObject<HTMLElement | null>
  isFullscreen?: boolean
  onToggleFullscreen?: () => void
  mobileColumns?: 1 | 2
  onCameraSelect?: (camera: Camera) => void
  onRuntimeStatusChange?: (cameraId: string, status: StreamRuntimeStatus) => void
  onResetFilters?: () => void
}

type GridLayout = {
  cols: number
  rows: number
}

function getStatusIndicator(status: StreamRuntimeStatus) {
  if (status === 'ready') {
    return { dot: 'bg-emerald-400', label: 'LIVE' }
  }

  if (status === 'error') {
    return { dot: 'bg-rose-400', label: 'ERR' }
  }

  return { dot: 'bg-amber-400', label: '…' }
}

function calculateBestLayout(
  cameraCount: number,
  containerWidth: number,
  containerHeight: number,
  gapPixels: number,
): GridLayout {
  if (cameraCount <= 1) {
    return { cols: 1, rows: 1 }
  }

  const videoAspect = 16 / 9
  let bestLayout: GridLayout = { cols: 1, rows: cameraCount }
  let bestArea = 0

  for (let cols = 1; cols <= cameraCount; cols += 1) {
    const rows = Math.ceil(cameraCount / cols)
    const widthWithGaps = containerWidth - (cols - 1) * gapPixels
    const heightWithGaps = containerHeight - (rows - 1) * gapPixels
    if (widthWithGaps <= 0 || heightWithGaps <= 0) {
      continue
    }

    const slotWidth = widthWithGaps / cols
    const slotHeight = heightWithGaps / rows
    const videoHeight = Math.min(slotHeight, slotWidth / videoAspect)
    const videoWidth = videoHeight * videoAspect
    const videoArea = videoWidth * videoHeight

    if (videoArea > bestArea) {
      bestArea = videoArea
      bestLayout = { cols, rows }
    }
  }

  return bestLayout
}

type MonitorFeedTileProps = {
  camera: Camera
  compact?: boolean
  onCameraSelect?: (camera: Camera) => void
  onRuntimeStatusChange?: (cameraId: string, status: StreamRuntimeStatus) => void
}

function MonitorFeedTile({
  camera,
  compact = false,
  onCameraSelect,
  onRuntimeStatusChange,
}: MonitorFeedTileProps) {
  const isSelectable = Boolean(onCameraSelect)
  const feed = camera.feed

  const {
    videoRef,
    localStatus,
    snapshotStreamUrl,
    handleMediaReady,
    handleMediaError,
  } = useCameraStream({
    camera,
    isActive: true,
    isMuted: true,
    onRuntimeStatusChange,
  })

  const statusIndicator = getStatusIndicator(localStatus)

  const handleSelect = () => {
    onCameraSelect?.(camera)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleSelect()
    }
  }

  return (
    <article
      className={`group relative overflow-hidden rounded-lg border border-white/10 bg-black ${
        compact ? 'aspect-video' : 'h-full w-full'
      } ${
        isSelectable
          ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400'
          : ''
      }`}
      onClick={isSelectable ? handleSelect : undefined}
      onKeyDown={isSelectable ? handleKeyDown : undefined}
      role={isSelectable ? 'button' : undefined}
      tabIndex={isSelectable ? 0 : undefined}
      aria-label={isSelectable ? `Open ${camera.name} in full-screen lightbox` : undefined}
    >
      {feed.kind === 'hls' ? (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          muted
          playsInline
          autoPlay
          poster={feed.posterUrl}
        />
      ) : feed.kind === 'iframe' ? (
        <iframe
          src={feed.embedUrl}
          className={`h-full w-full ${isSelectable ? 'pointer-events-none' : ''}`}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={`${camera.name} stream`}
          onLoad={handleMediaReady}
          onError={handleMediaError}
        />
      ) : (
        <img
          src={snapshotStreamUrl}
          alt={`${camera.name} live snapshot`}
          width={640}
          height={360}
          className="h-full w-full object-cover"
          loading="eager"
          onLoad={handleMediaReady}
          onError={handleMediaError}
        />
      )}

      {isSelectable ? (
        <div className="pointer-events-none absolute inset-0 rounded-lg border border-sky-400/0 transition-colors group-hover:border-sky-400/60 group-focus-visible:border-sky-400" />
      ) : null}

      {isSelectable ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border border-white/20 bg-[#090d14]/80 text-slate-100 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 className="h-3 w-3" />
        </span>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 pb-1.5 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold leading-tight text-slate-50">
              {camera.name}
            </p>
            <p className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-slate-300/85">
              {camera.area}
              {feed.kind === 'iframe' ? ' · Embed' : ''}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#090d14]/80 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide text-slate-200 ring-1 ring-white/12">
            <span className={`h-1.5 w-1.5 rounded-full ${statusIndicator.dot}`} aria-hidden="true" />
            <span>{statusIndicator.label}</span>
          </span>
        </div>
      </div>
    </article>
  )
}

const MONITOR_PAGE_SIZE = 24

export function MonitorWall({
  cameras,
  wallRef,
  isFullscreen = false,
  onToggleFullscreen,
  mobileColumns = 1,
  onCameraSelect,
  onRuntimeStatusChange,
  onResetFilters,
}: MonitorWallProps) {
  const internalWallRef = useRef<HTMLElement>(null)
  const resolvedWallRef = wallRef ?? internalWallRef
  const gridRef = useRef<HTMLDivElement>(null)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  )
  const camerasKey = useMemo(() => cameras.map((camera) => camera.id).join(','), [cameras])
  const [prevCamerasKey, setPrevCamerasKey] = useState(camerasKey)
  const [pageIndex, setPageIndex] = useState(0)
  const [layout, setLayout] = useState<GridLayout>({ cols: 4, rows: 4 })
  const gapPixels = 6

  if (prevCamerasKey !== camerasKey) {
    setPrevCamerasKey(camerasKey)
    setPageIndex(0)
  }

  const totalPages = Math.max(1, Math.ceil(cameras.length / MONITOR_PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, totalPages - 1)
  const visibleCameras = useMemo(() => {
    const start = safePageIndex * MONITOR_PAGE_SIZE
    return cameras.slice(start, start + MONITOR_PAGE_SIZE)
  }, [cameras, safePageIndex])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)')
    const syncViewport = () => setIsDesktop(mediaQuery.matches)
    syncViewport()
    mediaQuery.addEventListener('change', syncViewport)
    return () => {
      mediaQuery.removeEventListener('change', syncViewport)
    }
  }, [])

  useEffect(() => {
    if (!isDesktop && !isFullscreen) {
      return
    }
    const gridNode = gridRef.current
    if (!gridNode) {
      return
    }

    const updateLayout = () => {
      const rect = gridNode.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        return
      }
      setLayout(calculateBestLayout(visibleCameras.length, rect.width, rect.height, gapPixels))
    }

    updateLayout()
    const observer = new ResizeObserver(updateLayout)
    observer.observe(gridNode)
    window.addEventListener('resize', updateLayout)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateLayout)
    }
  }, [visibleCameras.length, isDesktop, isFullscreen])

  const desktopGridStyle = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
      gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
      gap: `${gapPixels}px`,
    }),
    [layout.cols, layout.rows],
  )

  if (cameras.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] px-6 py-16 text-center">
        <p className="text-sm font-medium text-slate-200">
          No verified live cameras match the current filters.
        </p>
        {onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-3 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            Reset filters
          </button>
        ) : null}
      </section>
    )
  }

  const pageStart = safePageIndex * MONITOR_PAGE_SIZE + 1
  const pageEnd = Math.min(cameras.length, (safePageIndex + 1) * MONITOR_PAGE_SIZE)

  return (
    <section
      ref={resolvedWallRef}
      aria-label="Live camera monitor wall"
      className={
        isDesktop || isFullscreen
          ? 'flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#06090f] p-2'
          : 'w-full pb-6'
      }
    >
      {isFullscreen || totalPages > 1 ? (
        <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-emerald-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
            {totalPages > 1
              ? `Showing ${pageStart}–${pageEnd} of ${cameras.length} live`
              : `Truckee Traffic · ${cameras.length} streaming`}
          </span>
          <div className="flex items-center gap-1.5">
            {totalPages > 1 ? (
              <div className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#111827] p-0.5 font-mono text-[11px] text-slate-200">
                <button
                  type="button"
                  onClick={() => setPageIndex((current) => Math.max(0, Math.min(current, totalPages - 1) - 1))}
                  disabled={safePageIndex === 0}
                  aria-label="Previous monitor wall page"
                  className="flex h-6 w-6 items-center justify-center rounded text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="px-1.5 tabular-nums text-slate-300">
                  {safePageIndex + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPageIndex((current) =>
                      Math.min(totalPages - 1, Math.min(current, totalPages - 1) + 1),
                    )
                  }
                  disabled={safePageIndex >= totalPages - 1}
                  aria-label="Next monitor wall page"
                  className="flex h-6 w-6 items-center justify-center rounded text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}
            {isFullscreen && onToggleFullscreen ? (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#111827] px-2.5 py-1 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit fullscreen</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {isDesktop || isFullscreen ? (
        <div ref={gridRef} className="grid min-h-0 flex-1" style={desktopGridStyle}>
          {visibleCameras.map((camera) => (
            <MonitorFeedTile
              key={camera.id}
              camera={camera}
              onCameraSelect={onCameraSelect}
              onRuntimeStatusChange={onRuntimeStatusChange}
            />
          ))}
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${mobileColumns === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          {visibleCameras.map((camera) => (
            <MonitorFeedTile
              key={camera.id}
              camera={camera}
              compact
              onCameraSelect={onCameraSelect}
              onRuntimeStatusChange={onRuntimeStatusChange}
            />
          ))}
        </div>
      )}
    </section>
  )
}
