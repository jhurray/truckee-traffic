import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { Crosshair, Maximize2 } from 'lucide-react'
import type { Camera } from '../data/cameraModel'
import type { StreamRuntimeStatus } from '../types/stream'

type CameraMapProps = {
  cameras: Camera[]
  runtimeStatusById: Record<string, StreamRuntimeStatus>
  onCameraSelect: (camera: Camera) => void
  onResetFilters?: () => void
}

type PositionedCamera = {
  camera: Camera
  lat: number
  lng: number
}

function getMarkerStyle(camera: Camera, runtimeStatus: StreamRuntimeStatus | undefined) {
  if (runtimeStatus === 'error' || camera.health === 'offline') {
    return { color: '#f59e0b', dotClass: 'bg-amber-400', label: 'Offline / Error' }
  }

  if (runtimeStatus === 'ready') {
    return { color: '#34d399', dotClass: 'bg-emerald-400', label: 'Streaming' }
  }

  if (runtimeStatus === 'loading') {
    return { color: '#38bdf8', dotClass: 'bg-sky-400', label: 'Connecting' }
  }

  if (camera.health === 'degraded') {
    return { color: '#fb923c', dotClass: 'bg-orange-400', label: 'Degraded' }
  }

  if (camera.health === 'live') {
    return { color: '#2dd4bf', dotClass: 'bg-teal-400', label: 'Verified live' }
  }

  return { color: '#94a3b8', dotClass: 'bg-slate-400', label: 'Unverified' }
}

function computePositionedCameras(cameras: Camera[]): PositionedCamera[] {
  const groups = new Map<string, Camera[]>()
  for (const camera of cameras) {
    const key = `${camera.coordinates.lat.toFixed(4)},${camera.coordinates.lng.toFixed(4)}`
    const existing = groups.get(key)
    if (existing) {
      existing.push(camera)
    } else {
      groups.set(key, [camera])
    }
  }

  const positioned: PositionedCamera[] = []
  for (const group of groups.values()) {
    if (group.length === 1) {
      positioned.push({
        camera: group[0],
        lat: group[0].coordinates.lat,
        lng: group[0].coordinates.lng,
      })
      continue
    }

    const offsetRadius = 0.0014
    group.forEach((camera, index) => {
      const angle = (2 * Math.PI * index) / group.length
      positioned.push({
        camera,
        lat: camera.coordinates.lat + Math.sin(angle) * offsetRadius,
        lng: camera.coordinates.lng + Math.cos(angle) * offsetRadius,
      })
    })
  }

  return positioned
}

function getMapCenter(cameras: PositionedCamera[]): [number, number] {
  const totals = cameras.reduce(
    (acc, item) => {
      acc.lat += item.lat
      acc.lng += item.lng
      return acc
    },
    { lat: 0, lng: 0 },
  )

  return [totals.lat / cameras.length, totals.lng / cameras.length]
}

function MapBoundsController({
  positionedCameras,
  fitToken,
}: {
  positionedCameras: PositionedCamera[]
  fitToken: number
}) {
  const map = useMap()

  useEffect(() => {
    if (positionedCameras.length === 0) {
      return
    }

    const fit = () => {
      map.invalidateSize({ animate: false })
      if (positionedCameras.length === 1) {
        map.setView([positionedCameras[0].lat, positionedCameras[0].lng], 13, { animate: false })
        return
      }

      const bounds = positionedCameras.map((item) => [item.lat, item.lng] as [number, number])
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12, animate: false })
    }

    const rafId = window.requestAnimationFrame(fit)
    const timerId = window.setTimeout(fit, 150)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timerId)
    }
  }, [fitToken, map, positionedCameras])

  return null
}

export function CameraMap({
  cameras,
  runtimeStatusById,
  onCameraSelect,
  onResetFilters,
}: CameraMapProps) {
  const [hoveredCameraId, setHoveredCameraId] = useState<string | null>(null)
  const [fitToken, setFitToken] = useState(0)

  const visibleCameras = useMemo(
    () =>
      cameras.filter(
        (camera) =>
          Number.isFinite(camera.coordinates.lat) && Number.isFinite(camera.coordinates.lng),
      ),
    [cameras],
  )

  const positionedCameras = useMemo(
    () => computePositionedCameras(visibleCameras),
    [visibleCameras],
  )

  if (positionedCameras.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] px-6 py-16 text-center">
        <p className="text-sm font-medium text-slate-200">
          No cameras with coordinates match the current filters.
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

  const mapCenter = getMapCenter(positionedCameras)

  return (
    <section
      aria-label="Interactive camera map"
      className="grid overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] lg:h-[calc(100dvh-140px)] lg:min-h-[520px] lg:grid-cols-[310px_minmax(0,1fr)] lg:grid-rows-1"
    >
      <aside className="order-2 flex max-h-[340px] min-h-0 flex-col overflow-hidden border-t border-[var(--color-border-subtle)] lg:order-1 lg:max-h-none lg:border-r lg:border-t-0">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-3.5 py-2.5">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Map Cameras
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {positionedCameras.length} plotted
          </span>
        </div>

        <ul className="flex-1 divide-y divide-white/6 overflow-y-auto overscroll-contain">
          {positionedCameras.map(({ camera }) => {
            const style = getMarkerStyle(camera, runtimeStatusById[camera.id])
            const isHovered = hoveredCameraId === camera.id

            return (
              <li key={camera.id}>
                <button
                  type="button"
                  onClick={() => onCameraSelect(camera)}
                  onMouseEnter={() => setHoveredCameraId(camera.id)}
                  onMouseLeave={() => setHoveredCameraId(null)}
                  onFocus={() => setHoveredCameraId(camera.id)}
                  onBlur={() => setHoveredCameraId(null)}
                  className={`flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/70 ${
                    isHovered ? 'bg-[#172033]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${style.dotClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-100">
                        {camera.name}
                      </p>
                      <p className="truncate font-mono text-[10px] uppercase tracking-[0.1em] text-slate-400">
                        {camera.area} · {camera.feed.kind}
                      </p>
                    </div>
                  </div>
                  <Maximize2 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      <div className="relative order-1 h-[54dvh] min-h-[360px] w-full overflow-hidden lg:order-2 lg:h-full lg:min-h-0">
        <MapContainer
          center={mapCenter}
          zoom={11}
          scrollWheelZoom
          className="h-full w-full"
        >
          <MapBoundsController positionedCameras={positionedCameras} fitToken={fitToken} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {positionedCameras.map(({ camera, lat, lng }) => {
            const runtimeStatus = runtimeStatusById[camera.id]
            const markerStyle = getMarkerStyle(camera, runtimeStatus)
            const isHighlighted = hoveredCameraId === camera.id

            return (
              <CircleMarker
                key={camera.id}
                center={[lat, lng]}
                radius={isHighlighted ? 11 : 8}
                pathOptions={{
                  color: isHighlighted ? '#f8fafc' : '#090d14',
                  fillColor: markerStyle.color,
                  fillOpacity: 0.92,
                  weight: isHighlighted ? 3 : 2,
                }}
                eventHandlers={{
                  click: () => onCameraSelect(camera),
                  mouseover: () => setHoveredCameraId(camera.id),
                  mouseout: () => setHoveredCameraId(null),
                }}
              >
                <Tooltip direction="top" opacity={0.96} offset={[0, -8]}>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-50">{camera.name}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      {camera.area} · {markerStyle.label}
                    </p>
                  </div>
                </Tooltip>
              </CircleMarker>
            )
          })}
        </MapContainer>

        <button
          type="button"
          onClick={() => setFitToken((value) => value + 1)}
          aria-label="Fit all visible cameras in map"
          className="absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090d14]/88 px-2.5 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-sm transition-colors hover:border-sky-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
        >
          <Crosshair className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          <span>Fit all</span>
        </button>

        <div className="pointer-events-none absolute bottom-6 left-3 z-[400] hidden flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/15 bg-[#090d14]/88 px-2.5 py-1.5 font-mono text-[10px] text-slate-200 shadow-lg backdrop-blur-sm sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
            Verified live
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Streaming
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-orange-400" aria-hidden="true" />
            Degraded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            Offline / Error
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden="true" />
            Unverified
          </span>
        </div>
      </div>
    </section>
  )
}
