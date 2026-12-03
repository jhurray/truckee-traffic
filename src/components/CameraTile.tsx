import { useMemo, useState } from 'react'
import {
  ExternalLink,
  Maximize2,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { Camera } from '../data/cameraModel'
import { useCameraStream } from '../hooks/useCameraStream'
import type { StreamRuntimeStatus } from '../types/stream'

type CameraTileProps = {
  camera: Camera
  isStreaming: boolean
  runtimeStatus: StreamRuntimeStatus
  onToggleStreaming: (cameraId: string) => void
  onRuntimeStatusChange: (cameraId: string, status: StreamRuntimeStatus) => void
  onCameraSelect: (camera: Camera) => void
}

function getFeedBadge(camera: Camera) {
  if (camera.feed.kind === 'hls') {
    return 'HLS'
  }
  if (camera.feed.kind === 'snapshot') {
    return `${camera.feed.refreshSeconds}s SNAP`
  }
  return 'EMBED'
}

export function CameraTile({
  camera,
  isStreaming,
  runtimeStatus,
  onToggleStreaming,
  onRuntimeStatusChange,
  onCameraSelect,
}: CameraTileProps) {
  const [isMuted, setIsMuted] = useState(true)
  const feed = camera.feed

  const {
    videoRef,
    previewImageUrl,
    snapshotStreamUrl,
    retryCount,
    canMute,
    refreshSnapshot,
    retry,
    handleMediaReady,
    handleMediaError,
  } = useCameraStream({
    camera,
    isActive: isStreaming,
    isMuted,
    onRuntimeStatusChange,
  })

  const statusMeta = useMemo(() => {
    if (isStreaming) {
      if (runtimeStatus === 'ready') {
        return {
          label: 'LIVE',
          dotClass: 'bg-emerald-400 animate-pulse',
          pillClass: 'border-emerald-400/40 bg-emerald-950/80 text-emerald-200',
        }
      }
      if (runtimeStatus === 'error') {
        return {
          label: 'ERROR',
          dotClass: 'bg-rose-400',
          pillClass: 'border-rose-400/45 bg-rose-950/85 text-rose-100',
        }
      }
      return {
        label: 'CONNECTING…',
        dotClass: 'bg-amber-400',
        pillClass: 'border-amber-400/40 bg-amber-950/80 text-amber-100',
      }
    }

    if (camera.health === 'live') {
      return {
        label: getFeedBadge(camera),
        dotClass: 'bg-teal-400',
        pillClass: 'border-white/15 bg-[#090d14]/80 text-slate-200',
      }
    }

    if (camera.health === 'degraded') {
      return {
        label: 'DEGRADED',
        dotClass: 'bg-orange-400',
        pillClass: 'border-orange-400/40 bg-orange-950/80 text-orange-100',
      }
    }

    if (camera.health === 'offline') {
      return {
        label: 'OFFLINE',
        dotClass: 'bg-amber-400',
        pillClass: 'border-amber-400/40 bg-amber-950/80 text-amber-100',
      }
    }

    return {
      label: 'UNVERIFIED',
      dotClass: 'bg-slate-400',
      pillClass: 'border-white/15 bg-[#090d14]/80 text-slate-300',
    }
  }, [camera, isStreaming, runtimeStatus])

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] transition-colors hover:border-[var(--color-border-strong)]">
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {isStreaming ? (
          feed.kind === 'hls' ? (
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              controls
              playsInline
              muted={isMuted}
              poster={feed.posterUrl}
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
              width={640}
              height={360}
              className="h-full w-full object-cover"
              loading="eager"
              onLoad={handleMediaReady}
              onError={handleMediaError}
            />
          )
        ) : (
          <>
            {previewImageUrl ? (
              <img
                src={previewImageUrl}
                alt={`${camera.name} preview`}
                width={640}
                height={360}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#0b1220] text-slate-400">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                  {getFeedBadge(camera)}
                </span>
                <span className="text-xs text-slate-500">Preview loads on start</span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

            <button
              type="button"
              onClick={() => onToggleStreaming(camera.id)}
              aria-label={`Start ${camera.name} stream`}
              className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors hover:bg-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#090d14]/75 text-white backdrop-blur-sm transition-transform duration-150 group-hover:scale-105 group-hover:border-sky-300/60 group-hover:bg-sky-500/25">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
            </button>
          </>
        )}

        {isStreaming && runtimeStatus === 'error' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 p-4 text-center backdrop-blur-[2px]">
            <p className="text-xs font-medium text-rose-200">Unable to load stream</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-[#172033] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:border-sky-400/50 hover:bg-sky-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <a
                href={camera.source.pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/50 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <span>Source</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : null}

        <div
          className={`pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-1.5 transition-opacity ${
            isStreaming && runtimeStatus === 'ready' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm ${statusMeta.pillClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} aria-hidden="true" />
            {statusMeta.label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onCameraSelect(camera)}
          aria-label={`Expand ${camera.name} in lightbox`}
          title="Open in lightbox"
          className={`absolute bottom-2 right-2.5 flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-[#090d14]/75 text-slate-200 backdrop-blur-sm transition-opacity hover:border-sky-400/50 hover:text-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
            isStreaming ? 'opacity-0 group-hover:opacity-100' : 'opacity-90 group-hover:opacity-100'
          }`}
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
            <span className="truncate">{camera.area}</span>
            {camera.priority === 'critical' ? (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 font-semibold text-amber-300">Priority</span>
              </>
            ) : null}
          </div>
          <h3 className="mt-0.5 truncate text-sm font-semibold leading-snug text-slate-50">
            <button
              type="button"
              onClick={() => onCameraSelect(camera)}
              className="max-w-full truncate text-left transition-colors hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              {camera.name}
            </button>
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleStreaming(camera.id)}
            aria-label={isStreaming ? `Stop ${camera.name}` : `Start ${camera.name}`}
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
              isStreaming
                ? 'border-amber-400/35 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                : 'border-white/12 bg-[#172033] text-slate-200 hover:border-sky-400/45 hover:bg-sky-500/15 hover:text-sky-100'
            }`}
          >
            {isStreaming ? (
              <>
                <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          {canMute ? (
            <button
              type="button"
              onClick={() => setIsMuted((current) => !current)}
              disabled={!isStreaming}
              aria-label={isMuted ? `Unmute ${camera.name}` : `Mute ${camera.name}`}
              title={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-[#090d14] text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              )}
            </button>
          ) : null}

          {feed.kind === 'snapshot' && isStreaming ? (
            <button
              type="button"
              onClick={refreshSnapshot}
              aria-label={`Refresh ${camera.name} snapshot`}
              title="Refresh snapshot"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-[#090d14] text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          <a
            href={camera.source.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open upstream ${camera.source.provider} page for ${camera.name}`}
            title={`Source: ${camera.source.provider}`}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:border-white/25 hover:bg-white/5 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  )
}
