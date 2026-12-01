import { useMemo, useState } from 'react'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@ui-sdk/react/popover'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/react/collapsible'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import {
  primaryTagGroups,
  technicalTagGroups,
  type AreaFilter,
  type CameraTagGroupOptions,
  type RegionFilterOption,
  type TagFilterMode,
} from '../data/cameraCatalog'
import type { CameraTag } from '../data/cameraTags'

type TagFilterPopoverProps = {
  areaFilter: AreaFilter
  regionOptions: RegionFilterOption[]
  onAreaFilterChange: (region: AreaFilter) => void
  selectedTags: CameraTag[]
  tagFilterMode: TagFilterMode
  onTagFilterModeChange: (mode: TagFilterMode) => void
  tagGroupOptions: CameraTagGroupOptions[]
  onToggleTag: (tag: CameraTag) => void
  onClearAll: () => void
}

export function TagFilterPopover({
  areaFilter,
  regionOptions,
  onAreaFilterChange,
  selectedTags,
  tagFilterMode,
  onTagFilterModeChange,
  tagGroupOptions,
  onToggleTag,
  onClearAll,
}: TagFilterPopoverProps) {
  const [tagQuery, setTagQuery] = useState('')
  const [isTechnicalOpen, setIsTechnicalOpen] = useState(false)
  const selectedTagSet = useMemo(() => new Set(selectedTags), [selectedTags])

  const activeFilterCount = selectedTags.length + (areaFilter !== 'all' ? 1 : 0)

  const normalizedQuery = tagQuery.trim().toLowerCase()

  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) {
      return tagGroupOptions
    }

    return tagGroupOptions
      .map((group) => ({
        ...group,
        tags: group.tags.filter((option) => option.label.toLowerCase().includes(normalizedQuery)),
      }))
      .filter((group) => group.tags.length > 0)
  }, [normalizedQuery, tagGroupOptions])

  const primaryGroups = useMemo(
    () => filteredGroups.filter((group) => primaryTagGroups.includes(group.group)),
    [filteredGroups],
  )

  const technicalGroups = useMemo(
    () => filteredGroups.filter((group) => technicalTagGroups.includes(group.group)),
    [filteredGroups],
  )

  return (
    <Popover>
      <PopoverTrigger
        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
          activeFilterCount > 0
            ? 'border-sky-400/45 bg-sky-500/15 text-sky-100 hover:bg-sky-500/25'
            : 'border-white/12 bg-[#111827] text-slate-300 hover:border-white/25 hover:text-white'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Filters</span>
        {activeFilterCount > 0 ? (
          <span className="rounded bg-sky-400/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sky-100">
            {activeFilterCount}
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="z-50 flex max-h-[min(78dvh,560px)] w-[min(380px,calc(100vw-24px))] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#111827] text-slate-100 shadow-2xl overscroll-contain"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <PopoverTitle className="text-sm font-semibold text-slate-50">
              Region &amp; Tag Filters
            </PopoverTitle>
            {activeFilterCount > 0 ? (
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sky-200">
                {activeFilterCount} active
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-md px-2 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-white/8 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                Reset
              </button>
            ) : null}
            <PopoverClose
              aria-label="Close filters"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </PopoverClose>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-3 overscroll-contain">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Region
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {regionOptions.map((option) => {
                const isSelected = areaFilter === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onAreaFilterChange(option.value)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                      isSelected
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                        : 'border-white/10 bg-[#172033] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span className="font-mono text-[10px] tabular-nums opacity-70">
                      {option.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Tags
              </p>
              <div
                className="inline-flex rounded-md border border-white/10 bg-[#090d14] p-0.5"
                role="group"
                aria-label="Tag matching mode"
              >
                <button
                  type="button"
                  onClick={() => onTagFilterModeChange('all')}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    tagFilterMode === 'all'
                      ? 'bg-sky-500/25 text-sky-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Match all
                </button>
                <button
                  type="button"
                  onClick={() => onTagFilterModeChange('any')}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    tagFilterMode === 'any'
                      ? 'bg-sky-500/25 text-sky-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Match any
                </button>
              </div>
            </div>

            <input
              type="search"
              name="tag-filter-search"
              aria-label="Filter tags"
              autoComplete="off"
              value={tagQuery}
              onChange={(event) => setTagQuery(event.target.value)}
              placeholder="Filter roads, resorts, locations…"
              className="w-full rounded-lg border border-white/12 bg-[#090d14] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:border-sky-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/40"
            />

            {primaryGroups.length === 0 && technicalGroups.length === 0 ? (
              <p className="py-2 text-xs text-slate-400">No matching tags for this view.</p>
            ) : (
              <div className="space-y-3">
                {primaryGroups.map((group) => (
                  <div key={group.group}>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      {group.label}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {group.tags.map((tagOption) => {
                        const isSelected = selectedTagSet.has(tagOption.tag)
                        return (
                          <button
                            key={tagOption.tag}
                            type="button"
                            onClick={() => onToggleTag(tagOption.tag)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                              isSelected
                                ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                                : 'border-white/10 bg-[#172033] text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span>{tagOption.label}</span>
                            <span className="font-mono text-[10px] tabular-nums opacity-65">
                              {tagOption.count}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}

                {technicalGroups.length > 0 ? (
                  <Collapsible
                    open={Boolean(normalizedQuery) || isTechnicalOpen}
                    onOpenChange={(nextOpen) => {
                      if (!normalizedQuery) {
                        setIsTechnicalOpen(nextOpen)
                      }
                    }}
                  >
                    <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-md border border-white/10 bg-[#090d14]/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70">
                      <span>Feed type, provider &amp; priority</span>
                      <ChevronDown
                        className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 group-data-open:rotate-180"
                        aria-hidden="true"
                      />
                    </CollapsibleTrigger>
                    <CollapsiblePanel>
                      <div className="space-y-3 pt-2.5">
                        {technicalGroups.map((group) => (
                          <div key={group.group}>
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                              {group.label}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {group.tags.map((tagOption) => {
                                const isSelected = selectedTagSet.has(tagOption.tag)
                                return (
                                  <button
                                    key={tagOption.tag}
                                    type="button"
                                    onClick={() => onToggleTag(tagOption.tag)}
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                                      isSelected
                                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                                        : 'border-white/10 bg-[#172033] text-slate-300 hover:border-white/25 hover:text-white'
                                    }`}
                                  >
                                    <span>{tagOption.label}</span>
                                    <span className="font-mono text-[10px] tabular-nums opacity-65">
                                      {tagOption.count}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CollapsiblePanel>
                  </Collapsible>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
