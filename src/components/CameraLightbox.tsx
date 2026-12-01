import { useEffect, useMemo, useState } from 'react'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { Camera } from '../data/cameraModel'
import { useCameraStream } from '../hooks/useCameraStream'
import type { StreamRuntimeStatus } from '../types/stream'

type CameraLightboxProps = {
  camera: Camera
  onClose: () => void
  onPrevious?: () => void
  onNext?: () => void
  positionLabel?: string
  onRuntimeStatusChange?: (cameraId: string, status: StreamRuntimeStatus) => void
  variant?: 'default' | 'full-page'
}

function getStatusBadge(runtimeStatus: StreamRuntimeStatus) {
  if (runtimeStatus === 'ready') {
    return {
      label: 'Live',
      dot: 'bg-emerald-400 animate-pulse',
      className: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100',
    }
  }

  if (runtimeStatus === 'error') {
    return {
      label: 'Stream error',
      dot: 'bg-rose-400',
      className: 'border-rose-400/40 bg-rose-500/15 text-rose-100',
    }
  }

  return {
    label: 'Connecting…',
    dot: 'bg-amber-400',
    className: 'border-amber-400/35 bg-amber-500/15 text-amber-100',
  }
}

export function CameraLightbox({
  camera,
  onClose,
  onPrevious,
  onNext,
  positionLabel,
  onRuntimeStatusChange,
  variant = 'default',
}: CameraLightboxProps) {
  const [isMuted, setIsMuted] = useState(true)
  const feed = camera.feed
  const isFullPage = variant === 'full-page'

  const {
    videoRef,
    localStatus,
    snapshotStreamUrl,
    retryCount,
    canMute,
    refreshSnapshot,
    retry,
    handleMediaReady,
    handleMediaError,
  } = useCameraStream({
    camera,
    isActive: true,
    isMuted,
    onRuntimeStatusChange,
  })

  const statusBadge = useMemo(() => getStatusBadge(localStatus), [localStatus])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'VIDEO' ||
          target.tagName === 'AUDIO' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          Boolean(target.closest('video, audio')))
      ) {
        return
      }
      if (event.key === 'ArrowLeft' && onPrevious) {
        event.preventDefault()
        onPrevious()
      } else if (event.key === 'ArrowRight' && onNext) {
        event.preventDefault()
        onNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onNext, onPrevious])

  const formattedCoords = `${camera.coordinates.lat.toFixed(4)}, ${camera.coordinates.lng.toFixed(4)}`

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogBackdrop className="fixed inset-0 z-[1000] bg-black/82 backdrop-blur-sm" />
      <DialogContent
        className={`fixed z-[1001] flex flex-col overflow-hidden bg-[#0b101a] text-slate-100 shadow-2xl overscroll-contain focus-visible:outline-none ${
          isFullPage
            ? 'inset-0 h-dvh w-screen rounded-none border-0'
            : 'left-1/2 top-1/2 max-h-[92dvh] w-[min(960px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/15'
        }`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <DialogDescription className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              <span>{camera.area}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{camera.feed.kind}</span>
              {positionLabel ? (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums text-slate-500">{positionLabel}</span>
                </>
              ) : null}
            </DialogDescription>
            <DialogTitle className="mt-0.5 truncate text-base font-semibold text-slate-50 sm:text-lg">
              {camera.name}
            </DialogTitle>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className={`hidden items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide sm:inline-flex ${statusBadge.className}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} aria-hidden="true" />
              {statusBadge.label}
            </span>

            {onPrevious ? (
              <button
                type="button"
                onClick={onPrevious}
                aria-label="Previous camera"
                title="Previous camera (Left arrow)"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#111827] text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            {onNext ? (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next camera"
                title="Next camera (Right arrow)"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#111827] text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            <DialogClose
              aria-label="Close camera lightbox"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#111827] text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>
        </header>

        <div
          className={`relative bg-black ${
            isFullPage ? 'min-h-0 flex-1' : 'aspect-video max-h-[calc(92dvh-116px)] w-full'
          }`}
        >
          {feed.kind === 'hls' ? (
            <video
              ref={videoRef}
              className={`h-full w-full ${isFullPage ? 'object-contain' : 'object-cover'}`}
              controls
              playsInline
              muted={isMuted}
              poster={feed.posterUrl}
              autoPlay
            />
          ) : feed.kind === 'iframe' ? (
            <iframe
              key={retryCount}
              src={feed.embedUrl}
              className="h-full w-full"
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
              className={`h-full w-full ${isFullPage ? 'object-contain' : 'object-cover'}`}
              loading="eager"
              onLoad={handleMediaReady}
              onError={handleMediaError}
            />
          )}

          {localStatus === 'error' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
              <p className="text-sm font-medium text-rose-200">
                Unable to play this feed right now.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry stream</span>
                </button>
                <a
                  href={camera.source.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <span>Open upstream page</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {canMute ? (
              <button
                type="button"
                onClick={() => setIsMuted((current) => !current)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#111827] px-2.5 py-1.5 font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>Unmute</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Mute</span>
                  </>
                )}
              </button>
            ) : null}

            {feed.kind === 'snapshot' ? (
              <button
                type="button"
                onClick={refreshSnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#111827] px-2.5 py-1.5 font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Refresh snapshot ({feed.refreshSeconds}s)</span>
              </button>
            ) : null}

            <a
              href={camera.source.pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <span>Provider: {camera.source.provider}</span>
              <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </a>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-500">
            <span>
              {formattedCoords}
              {camera.coordinates.estimated ? ' (est.)' : ''}
            </span>
            <span className="hidden sm:inline">Esc to close</span>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
