import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/react/collapsible'
import { ChevronDown, Play, Square } from 'lucide-react'
import { CameraLightbox } from './components/CameraLightbox'
import { CameraMap } from './components/CameraMap'
import { CameraTile } from './components/CameraTile'
import { FilterToolbar } from './components/FilterToolbar'
import { HighwayConditionsPanel } from './components/HighwayConditionsPanel'
import { MonitorWall } from './components/MonitorWall'
import { RoadsSkiView } from './components/RoadsSkiView'
import { TopNavBar, type ViewMode } from './components/TopNavBar'
import {
  cameras,
  categoryOrder,
  categorySectionTitleMap,
  getCameraPrioritySortRank,
  getCameraSearchMatchRank,
  getCameraStatusSortRank,
  getCameraTagGroups,
  getCategoryCounts,
  getRegionFilterOptions,
  isWorkingCamera,
  matchesAreaFilter,
  matchesCategoryFilter,
  matchesTagFilter,
  type AreaFilter,
  type CategoryFilter,
  type SortMode,
  type TagFilterMode,
} from './data/cameraCatalog'
import type { Camera, CameraCategory } from './data/cameraModel'
import type { CameraTag } from './data/cameraTags'
import { roadsLightboxOrder, skiingLightboxOrder } from './data/roadsAndSkiing'
import { useHighwayConditions } from './hooks/useHighwayConditions'
import type { StreamRuntimeStatus } from './types/stream'

type StreamControllerState = {
  activeById: Record<string, boolean>
  runtimeById: Record<string, StreamRuntimeStatus>
}

type StreamControllerAction =
  | { type: 'toggle_one'; cameraId: string }
  | { type: 'set_many'; cameraIds: string[]; value: boolean }
  | { type: 'runtime_update'; cameraId: string; status: StreamRuntimeStatus }

function isViewMode(value: string | null): value is ViewMode {
  return (
    value === 'streams' ||
    value === 'roads' ||
    value === 'skiing' ||
    value === 'map' ||
    value === 'monitor' ||
    value === 'highways'
  )
}

function getViewModeFromLocation(): ViewMode {
  if (typeof window === 'undefined') {
    return 'streams'
  }

  const queryMode = new URLSearchParams(window.location.search).get('view')
  if (isViewMode(queryMode)) {
    return queryMode
  }

  const hashMode = window.location.hash.replace('#', '')
  if (isViewMode(hashMode)) {
    return hashMode
  }

  return 'streams'
}

function buildViewModeUrl(viewMode: ViewMode): string {
  if (typeof window === 'undefined') {
    return viewMode === 'monitor' ? '#monitor' : '/'
  }

  const url = new URL(window.location.href)
  url.searchParams.delete('view')
  url.hash = viewMode === 'streams' ? '' : `#${viewMode}`
  return url.toString()
}

function createInitialStreamControllerState(): StreamControllerState {
  const activeById = Object.fromEntries(
    cameras.map((camera) => [camera.id, false]),
  ) as Record<string, boolean>
  const runtimeById = Object.fromEntries(
    cameras.map((camera) => [camera.id, 'idle' as StreamRuntimeStatus]),
  ) as Record<string, StreamRuntimeStatus>
  return { activeById, runtimeById }
}

function streamControllerReducer(
  state: StreamControllerState,
  action: StreamControllerAction,
): StreamControllerState {
  if (action.type === 'toggle_one') {
    const wasActive = Boolean(state.activeById[action.cameraId])
    return {
      activeById: {
        ...state.activeById,
        [action.cameraId]: !wasActive,
      },
      runtimeById: {
        ...state.runtimeById,
        [action.cameraId]: wasActive ? 'idle' : 'loading',
      },
    }
  }

  if (action.type === 'set_many') {
    const nextActiveById: Record<string, boolean> = { ...state.activeById }
    const nextRuntimeById: Record<string, StreamRuntimeStatus> = { ...state.runtimeById }

    for (const cameraId of action.cameraIds) {
      if (Boolean(state.activeById[cameraId]) === action.value) {
        continue
      }
      nextActiveById[cameraId] = action.value
      nextRuntimeById[cameraId] = action.value ? 'loading' : 'idle'
    }

    return {
      activeById: nextActiveById,
      runtimeById: nextRuntimeById,
    }
  }

  if (state.runtimeById[action.cameraId] === action.status) {
    return state
  }

  return {
    ...state,
    runtimeById: {
      ...state.runtimeById,
      [action.cameraId]: action.status,
    },
  }
}

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => getViewModeFromLocation())
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('all')
  const [selectedTags, setSelectedTags] = useState<CameraTag[]>([])
  const [tagFilterMode, setTagFilterMode] = useState<TagFilterMode>('all')
  const [searchText, setSearchText] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('priority')
  const [mobileMonitorColumns, setMobileMonitorColumns] = useState<1 | 2>(1)
  const [lightboxCameraId, setLightboxCameraId] = useState<string | null>(null)
  const [isMonitorFullscreen, setIsMonitorFullscreen] = useState(false)
  const monitorWallRef = useRef<HTMLElement>(null)

  const [streamControllerState, dispatchStreamController] = useReducer(
    streamControllerReducer,
    undefined,
    createInitialStreamControllerState,
  )

  const highwayState = useHighwayConditions()

  const handleToggleOne = useCallback((cameraId: string) => {
    dispatchStreamController({ type: 'toggle_one', cameraId })
  }, [])

  const handleRuntimeStatusChange = useCallback(
    (cameraId: string, status: StreamRuntimeStatus) => {
      dispatchStreamController({ type: 'runtime_update', cameraId, status })
    },
    [],
  )

  useEffect(() => {
    const syncViewModeFromLocation = () => {
      setViewMode(getViewModeFromLocation())
    }

    syncViewModeFromLocation()
    window.addEventListener('hashchange', syncViewModeFromLocation)
    window.addEventListener('popstate', syncViewModeFromLocation)

    return () => {
      window.removeEventListener('hashchange', syncViewModeFromLocation)
      window.removeEventListener('popstate', syncViewModeFromLocation)
    }
  }, [])

  useEffect(() => {
    const nextUrl = buildViewModeUrl(viewMode)
    if (window.location.href !== nextUrl) {
      window.history.replaceState({}, '', nextUrl)
    }
  }, [viewMode])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsMonitorFullscreen(document.fullscreenElement === monitorWallRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  const handleToggleMonitorFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement === monitorWallRef.current) {
        await document.exitFullscreen()
        return
      }
      await monitorWallRef.current?.requestFullscreen()
    } catch {
      // Browser may deny fullscreen if not user-initiated
    }
  }, [])

  const handleToggleTag = useCallback((tag: CameraTag) => {
    setSelectedTags((current) =>
      current.includes(tag)
        ? current.filter((activeTag) => activeTag !== tag)
        : [...current, tag],
    )
  }, [])

  const handleClearSecondaryFilters = useCallback(() => {
    setAreaFilter('all')
    setSelectedTags([])
  }, [])

  const handleResetAllFilters = useCallback(() => {
    setCategoryFilter('all')
    setAreaFilter('all')
    setSelectedTags([])
    setSearchText('')
  }, [])

  const handleJumpToRouteCameras = useCallback((routeNumber: '80' | '50') => {
    setAreaFilter('all')
    setSearchText('')
    if (routeNumber === '80') {
      setCategoryFilter('traffic')
      setSelectedTags(['i80'])
    } else {
      setCategoryFilter('traffic')
      setSelectedTags(['us50'])
    }
    setViewMode('streams')
  }, [])

  const regionOptions = useMemo(() => getRegionFilterOptions(cameras), [])

  const areaFilteredCameras = useMemo(
    () => cameras.filter((camera) => matchesAreaFilter(camera, areaFilter)),
    [areaFilter],
  )

  const tagFilteredBeforeCategory = useMemo(
    () =>
      areaFilteredCameras.filter((camera) =>
        matchesTagFilter(camera, selectedTags, tagFilterMode),
      ),
    [areaFilteredCameras, selectedTags, tagFilterMode],
  )

  const searchFilteredBeforeCategory = useMemo(() => {
    const query = searchText.trim().toLowerCase()
    if (!query) {
      return tagFilteredBeforeCategory
    }
    return tagFilteredBeforeCategory.filter(
      (camera) => getCameraSearchMatchRank(camera, query) < 99,
    )
  }, [searchText, tagFilteredBeforeCategory])

  const categoryCounts = useMemo(
    () => getCategoryCounts(searchFilteredBeforeCategory),
    [searchFilteredBeforeCategory],
  )

  const categoryFilteredCameras = useMemo(
    () =>
      areaFilteredCameras.filter((camera) => matchesCategoryFilter(camera, categoryFilter)),
    [areaFilteredCameras, categoryFilter],
  )

  const tagGroupOptions = useMemo(
    () => getCameraTagGroups(categoryFilteredCameras),
    [categoryFilteredCameras],
  )

  const filteredCameras = useMemo(
    () =>
      searchFilteredBeforeCategory.filter((camera) =>
        matchesCategoryFilter(camera, categoryFilter),
      ),
    [categoryFilter, searchFilteredBeforeCategory],
  )

  const sortedCameras = useMemo(() => {
    const query = searchText.trim().toLowerCase()

    return [...filteredCameras].sort((left, right) => {
      if (query) {
        const leftSearchRank = getCameraSearchMatchRank(left, query)
        const rightSearchRank = getCameraSearchMatchRank(right, query)
        if (leftSearchRank !== rightSearchRank) {
          return leftSearchRank - rightSearchRank
        }
      }

      if (sortMode === 'priority' || sortMode === 'status') {
        const leftStatusRank = getCameraStatusSortRank(left, streamControllerState.runtimeById)
        const rightStatusRank = getCameraStatusSortRank(right, streamControllerState.runtimeById)
        if (leftStatusRank !== rightStatusRank) {
          return leftStatusRank - rightStatusRank
        }
      }

      if (sortMode === 'priority') {
        const leftPriorityRank = getCameraPrioritySortRank(left)
        const rightPriorityRank = getCameraPrioritySortRank(right)
        if (leftPriorityRank !== rightPriorityRank) {
          return leftPriorityRank - rightPriorityRank
        }
      }

      const areaCompare = left.area.localeCompare(right.area)
      if (areaCompare !== 0) {
        return areaCompare
      }

      return left.name.localeCompare(right.name)
    })
  }, [filteredCameras, searchText, sortMode, streamControllerState.runtimeById])

  const monitorCameras = useMemo(() => {
    return [...filteredCameras]
      .filter((camera) => isWorkingCamera(camera))
      .sort((left, right) => {
        const leftPriority = getCameraPrioritySortRank(left)
        const rightPriority = getCameraPrioritySortRank(right)
        if (leftPriority !== rightPriority) {
          return leftPriority - rightPriority
        }
        const areaCompare = left.area.localeCompare(right.area)
        if (areaCompare !== 0) {
          return areaCompare
        }
        return left.name.localeCompare(right.name)
      })
  }, [filteredCameras])

  const groupedStreamSections = useMemo(() => {
    return categoryOrder
      .map((category) => ({
        category,
        title: categorySectionTitleMap[category],
        cameras: sortedCameras.filter((camera) => camera.category === category),
      }))
      .filter((section) => section.cameras.length > 0)
  }, [sortedCameras])

  const shouldGroupByCategory =
    viewMode === 'streams' && categoryFilter === 'all' && searchText.trim().length === 0

  const liveCatalogCount = useMemo(
    () => cameras.filter((camera) => camera.health === 'live').length,
    [],
  )

  const activeStreamCount = useMemo(
    () => Object.values(streamControllerState.activeById).filter(Boolean).length,
    [streamControllerState.activeById],
  )

  const visibleCameraIds = useMemo(() => sortedCameras.map((camera) => camera.id), [sortedCameras])

  const activeVisibleCount = useMemo(
    () =>
      visibleCameraIds.filter((cameraId) => Boolean(streamControllerState.activeById[cameraId]))
        .length,
    [streamControllerState.activeById, visibleCameraIds],
  )

  const allFilteredStreamsActive = useMemo(() => {
    if (visibleCameraIds.length === 0) {
      return false
    }
    return visibleCameraIds.every((cameraId) => Boolean(streamControllerState.activeById[cameraId]))
  }, [streamControllerState.activeById, visibleCameraIds])

  const handleToggleAllStreams = useCallback(() => {
    dispatchStreamController({
      type: 'set_many',
      cameraIds: visibleCameraIds,
      value: !allFilteredStreamsActive,
    })
  }, [allFilteredStreamsActive, visibleCameraIds])

  const handleToggleSectionStreams = useCallback(
    (sectionCameras: Camera[]) => {
      const ids = sectionCameras.map((camera) => camera.id)
      const allActive = ids.length > 0 && ids.every((id) => Boolean(streamControllerState.activeById[id]))
      dispatchStreamController({
        type: 'set_many',
        cameraIds: ids,
        value: !allActive,
      })
    },
    [streamControllerState.activeById],
  )

  const lightboxList =
    viewMode === 'monitor'
      ? monitorCameras
      : viewMode === 'roads'
        ? roadsLightboxOrder
        : viewMode === 'skiing'
          ? skiingLightboxOrder
          : sortedCameras

  const lightboxIndex = useMemo(() => {
    if (!lightboxCameraId) {
      return -1
    }
    return lightboxList.findIndex((camera) => camera.id === lightboxCameraId)
  }, [lightboxCameraId, lightboxList])

  const lightboxCamera = useMemo(() => {
    if (!lightboxCameraId) {
      return null
    }
    if (lightboxIndex >= 0) {
      return lightboxList[lightboxIndex]
    }
    return cameras.find((camera) => camera.id === lightboxCameraId) ?? null
  }, [lightboxCameraId, lightboxIndex, lightboxList])

  const handleOpenCameraLightbox = useCallback((camera: Camera) => {
    setLightboxCameraId(camera.id)
  }, [])

  const handleCloseCameraLightbox = useCallback(() => {
    setLightboxCameraId(null)
  }, [])

  const handleStepLightbox = useCallback(
    (delta: number) => {
      if (lightboxList.length <= 1 || lightboxIndex < 0) {
        return
      }
      const nextIndex = (lightboxIndex + delta + lightboxList.length) % lightboxList.length
      setLightboxCameraId(lightboxList[nextIndex].id)
    },
    [lightboxIndex, lightboxList],
  )

  const renderSection = (section: {
    category: CameraCategory
    title: string
    cameras: Camera[]
  }) => {
    const sectionActiveCount = section.cameras.filter((camera) =>
      Boolean(streamControllerState.activeById[camera.id]),
    ).length
    const allSectionActive =
      section.cameras.length > 0 && sectionActiveCount === section.cameras.length

    return (
      <Collapsible key={section.category} defaultOpen className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
          <CollapsibleTrigger className="group inline-flex min-w-0 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70">
            <ChevronDown
              className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-data-closed:-rotate-90"
              aria-hidden="true"
            />
            <h2 className="truncate font-mono text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
              {section.title}
            </h2>
            <span className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-slate-400">
              {section.cameras.length}
            </span>
          </CollapsibleTrigger>

          <button
            type="button"
            onClick={() => handleToggleSectionStreams(section.cameras)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#111827] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            {allSectionActive ? (
              <>
                <Square className="h-2.5 w-2.5 fill-current text-amber-300" aria-hidden="true" />
                <span>Stop section</span>
              </>
            ) : (
              <>
                <Play className="h-2.5 w-2.5 fill-current text-sky-300" aria-hidden="true" />
                <span>Play section</span>
              </>
            )}
          </button>
        </div>

        <CollapsiblePanel>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {section.cameras.map((camera) => (
              <CameraTile
                key={camera.id}
                camera={camera}
                isStreaming={Boolean(streamControllerState.activeById[camera.id])}
                runtimeStatus={streamControllerState.runtimeById[camera.id] ?? 'idle'}
                onToggleStreaming={handleToggleOne}
                onRuntimeStatusChange={handleRuntimeStatusChange}
                onCameraSelect={handleOpenCameraLightbox}
              />
            ))}
          </div>
        </CollapsiblePanel>
      </Collapsible>
    )
  }

  return (
    <div
      className={`flex flex-col bg-[#090d14] text-slate-50 ${
        viewMode === 'monitor' ? 'min-h-dvh md:h-dvh md:overflow-hidden' : 'min-h-dvh'
      }`}
    >
      <TopNavBar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        liveCount={liveCatalogCount}
        activeStreamCount={activeStreamCount}
        monitorCount={monitorCameras.length}
        routes={highwayState.routes}
        isHighwaysLoading={highwayState.isLoading}
        monitorShareUrl={buildViewModeUrl('monitor')}
        isMonitorFullscreen={isMonitorFullscreen}
        onToggleMonitorFullscreen={() => void handleToggleMonitorFullscreen()}
      />

      {viewMode !== 'highways' && viewMode !== 'roads' && viewMode !== 'skiing' ? (
        <FilterToolbar
          viewMode={viewMode}
          categoryFilter={categoryFilter}
          categoryCounts={categoryCounts}
          onCategoryFilterChange={setCategoryFilter}
          areaFilter={areaFilter}
          regionOptions={regionOptions}
          onAreaFilterChange={setAreaFilter}
          selectedTags={selectedTags}
          tagFilterMode={tagFilterMode}
          onTagFilterModeChange={setTagFilterMode}
          tagGroupOptions={tagGroupOptions}
          onToggleTag={handleToggleTag}
          onClearSecondaryFilters={handleClearSecondaryFilters}
          searchText={searchText}
          onSearchTextChange={setSearchText}
          onResetAllFilters={handleResetAllFilters}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          visibleCount={sortedCameras.length}
          activeVisibleCount={activeVisibleCount}
          allFilteredStreamsActive={allFilteredStreamsActive}
          onToggleAllStreams={handleToggleAllStreams}
          mobileMonitorColumns={mobileMonitorColumns}
          onMobileMonitorColumnsChange={setMobileMonitorColumns}
        />
      ) : null}

      {viewMode === 'monitor' ? (
        <main className="flex min-h-0 flex-1 flex-col px-3 pt-2.5 sm:px-5 md:p-0">
          <MonitorWall
            cameras={monitorCameras}
            wallRef={monitorWallRef}
            isFullscreen={isMonitorFullscreen}
            onToggleFullscreen={() => void handleToggleMonitorFullscreen()}
            mobileColumns={mobileMonitorColumns}
            onCameraSelect={handleOpenCameraLightbox}
            onResetFilters={handleResetAllFilters}
          />
        </main>
      ) : (
        <main
          className={`mx-auto flex w-full max-w-[1680px] flex-1 flex-col px-3 pt-3 sm:px-5 ${
            viewMode === 'map' ? 'pb-4' : 'pb-8'
          }`}
        >
          {viewMode === 'roads' || viewMode === 'skiing' ? (
            <RoadsSkiView
              focus={viewMode}
              onFocusChange={setViewMode}
              routes={highwayState.routes}
              isHighwaysLoading={highwayState.isLoading}
              activeById={streamControllerState.activeById}
              runtimeById={streamControllerState.runtimeById}
              onToggleStreaming={handleToggleOne}
              onRuntimeStatusChange={handleRuntimeStatusChange}
              onToggleSection={handleToggleSectionStreams}
              onCameraSelect={handleOpenCameraLightbox}
            />
          ) : viewMode === 'highways' ? (
            <HighwayConditionsPanel
              state={highwayState}
              onJumpToRouteCameras={handleJumpToRouteCameras}
            />
          ) : viewMode === 'map' ? (
            <CameraMap
              cameras={sortedCameras}
              runtimeStatusById={streamControllerState.runtimeById}
              onCameraSelect={handleOpenCameraLightbox}
              onResetFilters={handleResetAllFilters}
            />
          ) : sortedCameras.length === 0 ? (
            <section className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[#111827] px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-200">
                No cameras match your current search or filter selection.
              </p>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="mt-3 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                Reset filters
              </button>
            </section>
          ) : shouldGroupByCategory ? (
            <div className="space-y-6">{groupedStreamSections.map(renderSection)}</div>
          ) : (
            <section
              aria-label="Filtered cameras"
              className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
            >
              {sortedCameras.map((camera) => (
                <CameraTile
                  key={camera.id}
                  camera={camera}
                  isStreaming={Boolean(streamControllerState.activeById[camera.id])}
                  runtimeStatus={streamControllerState.runtimeById[camera.id] ?? 'idle'}
                  onToggleStreaming={handleToggleOne}
                  onRuntimeStatusChange={handleRuntimeStatusChange}
                  onCameraSelect={handleOpenCameraLightbox}
                />
              ))}
            </section>
          )}

          <footer className="mt-8 border-t border-white/8 pt-4 text-xs text-slate-500">
            Streams are sourced from Caltrans, NDOT/NVRoads, ALERTCalifornia, Brownrice, Ozolio,
            HDOnTap, and YouTube Live and stay paused until started. Last stream verification:
            December 2, 2026. Coordinates are editable in{' '}
            <code className="font-mono text-slate-400">src/data/cameras.ts</code>.
          </footer>
        </main>
      )}

      {lightboxCamera ? (
        <CameraLightbox
          key={lightboxCamera.id}
          camera={lightboxCamera}
          onClose={handleCloseCameraLightbox}
          onPrevious={lightboxList.length > 1 ? () => handleStepLightbox(-1) : undefined}
          onNext={lightboxList.length > 1 ? () => handleStepLightbox(1) : undefined}
          positionLabel={
            lightboxIndex >= 0 ? `${lightboxIndex + 1} / ${lightboxList.length}` : undefined
          }
          variant={viewMode === 'monitor' ? 'full-page' : 'default'}
        />
      ) : null}
    </div>
  )
}

export default App
