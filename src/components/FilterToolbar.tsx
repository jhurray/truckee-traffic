import { useEffect, useRef } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Columns2,
  Play,
  Rows2,
  Search,
  Square,
  X,
} from 'lucide-react'
import {
  areaFilterLabelMap,
  categoryLabelMap,
  categoryOrder,
  getCameraTagLabel,
  type AreaFilter,
  type CameraTagGroupOptions,
  type CategoryFilter,
  type RegionFilterOption,
  type SortMode,
  type TagFilterMode,
} from '../data/cameraCatalog'
import type { CameraTag } from '../data/cameraTags'
import { TagFilterPopover } from './TagFilterPopover'
import type { ViewMode } from './TopNavBar'

type FilterToolbarProps = {
  viewMode: Exclude<ViewMode, 'highways' | 'roads' | 'skiing'>
  categoryFilter: CategoryFilter
  categoryCounts: Record<CategoryFilter, number>
  onCategoryFilterChange: (category: CategoryFilter) => void
  areaFilter: AreaFilter
  regionOptions: RegionFilterOption[]
  onAreaFilterChange: (region: AreaFilter) => void
  selectedTags: CameraTag[]
  tagFilterMode: TagFilterMode
  onTagFilterModeChange: (mode: TagFilterMode) => void
  tagGroupOptions: CameraTagGroupOptions[]
  onToggleTag: (tag: CameraTag) => void
  onClearSecondaryFilters: () => void
  searchText: string
  onSearchTextChange: (value: string) => void
  onResetAllFilters: () => void
  sortMode: SortMode
  onSortModeChange: (mode: SortMode) => void
  visibleCount: number
  activeVisibleCount: number
  allFilteredStreamsActive: boolean
  onToggleAllStreams: () => void
  mobileMonitorColumns: 1 | 2
  onMobileMonitorColumnsChange: (columns: 1 | 2) => void
}

const sortOptions: Array<{ value: SortMode; label: string }> = [
  { value: 'priority', label: 'Priority & status' },
  { value: 'status', label: 'Live status' },
  { value: 'alpha', label: 'Area A–Z' },
]

export function FilterToolbar({
  viewMode,
  categoryFilter,
  categoryCounts,
  onCategoryFilterChange,
  areaFilter,
  regionOptions,
  onAreaFilterChange,
  selectedTags,
  tagFilterMode,
  onTagFilterModeChange,
  tagGroupOptions,
  onToggleTag,
  onClearSecondaryFilters,
  searchText,
  onSearchTextChange,
  onResetAllFilters,
  sortMode,
  onSortModeChange,
  visibleCount,
  activeVisibleCount,
  allFilteredStreamsActive,
  onToggleAllStreams,
  mobileMonitorColumns,
  onMobileMonitorColumnsChange,
}: FilterToolbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      if (document.querySelector('[data-slot="dialog-content"], [role="dialog"]')) {
        return
      }
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      searchInputRef.current?.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const categoryOptions: CategoryFilter[] = ['all', ...categoryOrder]
  const hasSecondaryFilters =
    areaFilter !== 'all' || selectedTags.length > 0 || searchText.trim().length > 0

  return (
    <section
      aria-label="Camera filters and controls"
      className="sticky top-[88px] z-20 border-b border-[var(--color-border-subtle)] bg-[#090d14]/88 backdrop-blur-md lg:top-[53px]"
    >
      <div className="mx-auto max-w-[1680px] px-3 py-2 sm:px-5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="no-scrollbar flex items-center gap-1 overflow-x-auto"
            role="group"
            aria-label="Camera category"
          >
            {categoryOptions.map((option) => {
              const isSelected = categoryFilter === option
              const count = categoryCounts[option]
              if (option !== 'all' && count === 0) {
                return null
              }
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onCategoryFilterChange(option)}
                  aria-pressed={isSelected}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:gap-1.5 sm:px-2.5 ${
                    isSelected
                      ? 'border-sky-400/45 bg-sky-500/18 text-sky-100'
                      : 'border-white/10 bg-[#111827] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span>{categoryLabelMap[option]}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-70">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-2xl lg:justify-end">
            <div className="relative min-w-0 flex-1 lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="camera-search"
                name="camera-search"
                type="search"
                autoComplete="off"
                aria-label="Search cameras, roads, or resorts"
                value={searchText}
                onChange={(event) => onSearchTextChange(event.target.value)}
                placeholder="Search cameras, roads, resorts…"
                className="h-8 w-full rounded-lg border border-white/12 bg-[#111827] pl-8 pr-8 text-xs text-slate-100 placeholder:text-slate-500 transition-colors focus-visible:border-sky-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/40"
              />
              {searchText ? (
                <button
                  type="button"
                  onClick={() => onSearchTextChange('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-white/12 bg-[#090d14] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline-block"
                >
                  /
                </kbd>
              )}
            </div>

            <TagFilterPopover
              areaFilter={areaFilter}
              regionOptions={regionOptions}
              onAreaFilterChange={onAreaFilterChange}
              selectedTags={selectedTags}
              tagFilterMode={tagFilterMode}
              onTagFilterModeChange={onTagFilterModeChange}
              tagGroupOptions={tagGroupOptions}
              onToggleTag={onToggleTag}
              onClearAll={onClearSecondaryFilters}
            />

            {viewMode === 'streams' ? (
              <>
                <Select
                  value={sortMode}
                  onValueChange={(nextValue) => {
                    if (nextValue) {
                      onSortModeChange(nextValue)
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Sort cameras"
                    className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/12 bg-[#111827] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:inline-flex"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <SelectValue />
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent
                    side="bottom"
                    align="end"
                    sideOffset={6}
                    className="z-50 min-w-[180px] rounded-xl border border-white/15 bg-[#111827] p-1 text-slate-100 shadow-2xl"
                  >
                    {sortOptions.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none data-highlighted:bg-white/8 data-selected:text-sky-200"
                      >
                        <span>{option.label}</span>
                        <SelectItemIndicator>
                          <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <button
                  type="button"
                  onClick={onToggleAllStreams}
                  disabled={visibleCount === 0}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-40 ${
                    allFilteredStreamsActive || activeVisibleCount > 0
                      ? 'border-amber-400/35 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                      : 'border-white/12 bg-[#172033] text-slate-100 hover:border-sky-400/40 hover:bg-sky-500/15 hover:text-sky-100'
                  }`}
                >
                  {allFilteredStreamsActive ? (
                    <>
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span className="hidden sm:inline">Stop visible</span>
                      <span className="font-mono text-[11px] tabular-nums">({visibleCount})</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span className="hidden sm:inline">Start visible</span>
                      <span className="font-mono text-[11px] tabular-nums">({visibleCount})</span>
                    </>
                  )}
                </button>
              </>
            ) : null}

            {viewMode === 'monitor' ? (
              <div
                className="inline-flex shrink-0 rounded-lg border border-white/12 bg-[#111827] p-0.5 md:hidden"
                role="group"
                aria-label="Mobile wall columns"
              >
                <button
                  type="button"
                  onClick={() => onMobileMonitorColumnsChange(1)}
                  aria-label="Single column monitor stack"
                  aria-pressed={mobileMonitorColumns === 1}
                  className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    mobileMonitorColumns === 1
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Rows2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onMobileMonitorColumnsChange(2)}
                  aria-label="Two column monitor grid"
                  aria-pressed={mobileMonitorColumns === 2}
                  className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    mobileMonitorColumns === 2
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {hasSecondaryFilters ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/8 pt-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
              Active:
            </span>
            {areaFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => onAreaFilterChange('all')}
                className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <span>Region: {areaFilterLabelMap[areaFilter]}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleTag(tag)}
                className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <span>{getCameraTagLabel(tag)}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
            {searchText.trim() ? (
              <button
                type="button"
                onClick={() => onSearchTextChange('')}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/8 px-2 py-0.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <span>“{searchText.trim()}”</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onResetAllFilters}
              className="ml-auto text-[11px] font-medium text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              Reset all
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
