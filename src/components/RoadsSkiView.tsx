import type { ReactNode } from 'react'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/react/collapsible'
import { ChevronDown, MountainSnow, Play, Route, Square } from 'lucide-react'
import { getCameraPreviewImage } from '../data/cameraCatalog'
import { cleanCaltransMessage } from '../data/highwayConditions'
import type { Camera } from '../data/cameraModel'
import {
  roadCorridors,
  skiResorts,
  unplacedCameras,
  type GuideFocus,
  type RoadCorridor,
  type SkiResort,
} from '../data/roadsAndSkiing'
import type { HighwayRouteCondition, HighwayRouteStatus } from '../types/highway'
import type { StreamRuntimeStatus } from '../types/stream'
import { CameraTile } from './CameraTile'

type RoadsSkiViewProps = {
  focus: GuideFocus
  onFocusChange: (focus: GuideFocus) => void
  routes: HighwayRouteCondition[]
  isHighwaysLoading: boolean
  activeById: Record<string, boolean>
  runtimeById: Record<string, StreamRuntimeStatus>
  onToggleStreaming: (cameraId: string) => void
  onRuntimeStatusChange: (cameraId: string, status: StreamRuntimeStatus) => void
  onToggleSection: (cameras: Camera[]) => void
  onCameraSelect: (camera: Camera) => void
}

const focusOptions: Array<{ value: GuideFocus; label: string; Icon: typeof Route }> = [
  { value: 'roads', label: 'Roads', Icon: Route },
  { value: 'skiing', label: 'Skiing', Icon: MountainSnow },
]

const statusTone: Record<HighwayRouteStatus, { dot: string; text: string; label: string }> = {
  open: { dot: 'bg-emerald-400', text: 'text-emerald-200', label: 'Open' },
  restricted: { dot: 'bg-amber-400', text: 'text-amber-200', label: 'Restricted' },
  closed: { dot: 'bg-rose-400', text: 'text-rose-200', label: 'Closed' },
  unknown: { dot: 'bg-slate-500', text: 'text-slate-400', label: 'Status n/a' },
}

function getSectionDomId(id: string) {
  return `guide-${id}`
}

function scrollToSection(id: string) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(getSectionDomId(id))
    ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

function CaltransStatus({
  route,
  isLoading,
}: {
  route: HighwayRouteCondition | undefined
  isLoading: boolean
}) {
  const tone = statusTone[route?.status ?? 'unknown']
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium ${tone.text}`}
      title={route?.fetchError ?? undefined}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
      {isLoading ? 'Checking Caltrans…' : `Caltrans: ${tone.label}`}
    </span>
  )
}

function SectionPlayButton({
  sectionCameras,
  activeById,
  onToggleSection,
}: {
  sectionCameras: Camera[]
  activeById: Record<string, boolean>
  onToggleSection: (cameras: Camera[]) => void
}) {
  const allActive =
    sectionCameras.length > 0 && sectionCameras.every((camera) => Boolean(activeById[camera.id]))
  return (
    <button
      type="button"
      onClick={() => onToggleSection(sectionCameras)}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#111827] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
    >
      {allActive ? (
        <>
          <Square className="h-2.5 w-2.5 fill-current text-amber-300" aria-hidden="true" />
          <span>Stop all</span>
        </>
      ) : (
        <>
          <Play className="h-2.5 w-2.5 fill-current text-sky-300" aria-hidden="true" />
          <span>Play all</span>
        </>
      )}
    </button>
  )
}

function AccessCameraChip({
  camera,
  onSelect,
}: {
  camera: Camera
  onSelect: (camera: Camera) => void
}) {
  const previewUrl = getCameraPreviewImage(camera)
  return (
    <li className="w-44 shrink-0 sm:w-48">
      <button
        type="button"
        onClick={() => onSelect(camera)}
        className="group flex w-full items-center gap-2 rounded-lg border border-white/8 bg-[#0d1420] p-1.5 text-left transition-colors hover:border-white/20 hover:bg-[#131c2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
      >
        <span className="relative aspect-video w-16 shrink-0 overflow-hidden rounded bg-black">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt=""
              width={64}
              height={36}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium text-slate-200 group-hover:text-white">
            {camera.name}
          </span>
          <span className="block truncate font-mono text-[10px] text-slate-500">{camera.area}</span>
        </span>
      </button>
    </li>
  )
}

function CameraGrid({
  sectionCameras,
  props,
}: {
  sectionCameras: Camera[]
  props: RoadsSkiViewProps
}) {
  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {sectionCameras.map((camera) => (
        <CameraTile
          key={camera.id}
          camera={camera}
          isStreaming={Boolean(props.activeById[camera.id])}
          runtimeStatus={props.runtimeById[camera.id] ?? 'idle'}
          onToggleStreaming={props.onToggleStreaming}
          onRuntimeStatusChange={props.onRuntimeStatusChange}
          onCameraSelect={props.onCameraSelect}
        />
      ))}
    </div>
  )
}

function SectionHeader({
  label,
  title,
  subtitle,
  count,
  status,
  action,
}: {
  label?: string
  title: string
  subtitle: string
  count: number
  status?: ReactNode
  action: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/8 pb-2">
      <CollapsibleTrigger className="group flex min-w-0 items-start gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70">
        <ChevronDown
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-data-closed:-rotate-90"
          aria-hidden="true"
        />
        <span className="min-w-0">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            {label ? (
              <span
                className="rounded border border-white/15 bg-white/5 px-1.5 py-px font-mono text-[11px] font-semibold text-slate-100"
                translate="no"
              >
                {label}
              </span>
            ) : null}
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              {title}
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-slate-500">
              {count} {count === 1 ? 'cam' : 'cams'}
            </span>
          </span>
          <span className="mt-0.5 block text-xs text-slate-400">{subtitle}</span>
        </span>
      </CollapsibleTrigger>
      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        {status}
        {action}
      </div>
    </div>
  )
}

function CorridorSection({
  corridor,
  route,
  props,
}: {
  corridor: RoadCorridor
  route: HighwayRouteCondition | undefined
  props: RoadsSkiViewProps
}) {
  const leadAlert = route?.alerts[0]
  return (
    <Collapsible
      defaultOpen
      id={getSectionDomId(corridor.id)}
      className="scroll-mt-28 space-y-3"
    >
      <SectionHeader
        label={corridor.routeLabel}
        title={corridor.name}
        subtitle={corridor.span}
        count={corridor.cameras.length}
        status={
          corridor.caltransRoute ? (
            <CaltransStatus route={route} isLoading={props.isHighwaysLoading} />
          ) : null
        }
        action={
          <SectionPlayButton
            sectionCameras={corridor.cameras}
            activeById={props.activeById}
            onToggleSection={props.onToggleSection}
          />
        }
      />
      <CollapsiblePanel className="space-y-3">
        {leadAlert ? (
          <p
            className={`line-clamp-2 border-l-2 pl-2.5 text-xs ${
              leadAlert.severity === 'closure'
                ? 'border-rose-400/70 text-rose-100/90'
                : 'border-amber-400/70 text-amber-100/90'
            }`}
          >
            {cleanCaltransMessage(leadAlert.message)}
            {route && route.alerts.length > 1 ? (
              <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                +{route.alerts.length - 1} more in Highways
              </span>
            ) : null}
          </p>
        ) : null}
        <CameraGrid sectionCameras={corridor.cameras} props={props} />
      </CollapsiblePanel>
    </Collapsible>
  )
}

function ResortSection({
  resort,
  route,
  props,
}: {
  resort: SkiResort
  route: HighwayRouteCondition | undefined
  props: RoadsSkiViewProps
}) {
  return (
    <Collapsible defaultOpen id={getSectionDomId(resort.id)} className="scroll-mt-28 space-y-3">
      <SectionHeader
        title={resort.name}
        subtitle={resort.area}
        count={resort.cameras.length}
        action={
          <SectionPlayButton
            sectionCameras={resort.cameras}
            activeById={props.activeById}
            onToggleSection={props.onToggleSection}
          />
        }
      />
      <CollapsiblePanel className="space-y-3">
        <CameraGrid sectionCameras={resort.cameras} props={props} />
        {resort.accessCameras.length > 0 ? (
          <div className="rounded-lg border border-white/6 bg-[#0b111b] px-2.5 py-2">
            <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Getting there
              </h3>
              <span className="text-xs text-slate-300">{resort.accessLabel}</span>
              {resort.caltransRoute ? (
                <CaltransStatus route={route} isLoading={props.isHighwaysLoading} />
              ) : null}
            </div>
            <ul className="-mx-1 flex gap-2 overflow-x-auto overscroll-x-contain px-1 pb-0.5">
              {resort.accessCameras.map((camera) => (
                <AccessCameraChip key={camera.id} camera={camera} onSelect={props.onCameraSelect} />
              ))}
            </ul>
          </div>
        ) : null}
      </CollapsiblePanel>
    </Collapsible>
  )
}

export function RoadsSkiView(props: RoadsSkiViewProps) {
  const { focus, onFocusChange, routes } = props
  const routeByNumber = new Map(routes.map((route) => [route.routeNumber, route]))
  const jumpItems =
    focus === 'roads'
      ? [
          ...roadCorridors.map((corridor) => ({
            id: corridor.id,
            label: corridor.routeLabel === 'Local' ? 'Town' : corridor.routeLabel,
            count: corridor.cameras.length,
            status: corridor.caltransRoute
              ? routeByNumber.get(corridor.caltransRoute)?.status
              : undefined,
          })),
          ...(unplacedCameras.length > 0
            ? [{ id: 'lake-town', label: 'Lake views', count: unplacedCameras.length, status: undefined }]
            : []),
        ]
      : skiResorts.map((resort) => ({
          id: resort.id,
          label: resort.name,
          count: resort.cameras.length,
          status: undefined,
        }))

  return (
    <div className="space-y-6">
      <nav
        aria-label="Roads and skiing sections"
        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3"
      >
        <div
          role="radiogroup"
          aria-label="Organize cameras by"
          className="inline-flex shrink-0 self-start rounded-lg border border-white/10 bg-[#111827] p-0.5"
        >
          {focusOptions.map(({ value, label, Icon }) => {
            const isSelected = focus === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onFocusChange(value)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                  isSelected
                    ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </div>

        <ul className="-mx-3 flex min-w-0 gap-1.5 overflow-x-auto overscroll-x-contain px-3 sm:mx-0 sm:px-0">
          {jumpItems.map((item) => (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/8 px-2 py-1 text-xs text-slate-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                {item.status ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusTone[item.status].dot}`}
                    aria-label={statusTone[item.status].label}
                  />
                ) : null}
                <span translate="no">{item.label}</span>
                <span className="font-mono text-[10px] tabular-nums text-slate-500">
                  {item.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {focus === 'roads' ? (
        <>
          {roadCorridors.map((corridor) => (
            <CorridorSection
              key={corridor.id}
              corridor={corridor}
              route={corridor.caltransRoute ? routeByNumber.get(corridor.caltransRoute) : undefined}
              props={props}
            />
          ))}
          {unplacedCameras.length > 0 ? (
            <Collapsible
              defaultOpen
              id={getSectionDomId('lake-town')} className="scroll-mt-28 space-y-3">
              <SectionHeader
                title="Lake & town views"
                subtitle="Shoreline and village cams off the main corridors"
                count={unplacedCameras.length}
                action={
                  <SectionPlayButton
                    sectionCameras={unplacedCameras}
                    activeById={props.activeById}
                    onToggleSection={props.onToggleSection}
                  />
                }
              />
              <CollapsiblePanel>
                <CameraGrid sectionCameras={unplacedCameras} props={props} />
              </CollapsiblePanel>
            </Collapsible>
          ) : null}
        </>
      ) : (
        skiResorts.map((resort) => (
          <ResortSection
            key={resort.id}
            resort={resort}
            route={resort.caltransRoute ? routeByNumber.get(resort.caltransRoute) : undefined}
            props={props}
          />
        ))
      )}
    </div>
  )
}
