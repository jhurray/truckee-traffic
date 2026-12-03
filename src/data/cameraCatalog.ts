import { cameras } from './cameras'
import {
  cameraTagDefinitions,
  cameraTagGroupLabelMap,
  cameraTagGroupOrder,
  type CameraTag,
  type CameraTagGroup,
} from './cameraTags'
import type { Camera, CameraCategory, CameraPriority, CameraRegion } from './cameraModel'
import type { StreamRuntimeStatus } from '../types/stream'

export type AreaFilter = 'all' | CameraRegion
export type CategoryFilter = 'all' | CameraCategory
export type TagFilterMode = 'all' | 'any'
export type SortMode = 'priority' | 'status' | 'alpha'

export type CameraTagOption = {
  tag: CameraTag
  label: string
  count: number
}

export type CameraTagGroupOptions = {
  group: CameraTagGroup
  label: string
  tags: CameraTagOption[]
}

export type RegionFilterOption = {
  value: AreaFilter
  label: string
  count: number
}

export const areaFilterLabelMap: Record<AreaFilter, string> = {
  all: 'All regions',
  truckee: 'Truckee',
  other: 'North Shore & Passes',
  nevada: 'Nevada & East Shore',
  'south-lake': 'South Lake',
  sierra: 'Sierra & Foothills',
}

export const categoryOrder: CameraCategory[] = ['traffic', 'resort', 'scenic', 'community']

export const categoryLabelMap: Record<CategoryFilter, string> = {
  all: 'All',
  traffic: 'Traffic',
  resort: 'Resorts',
  scenic: 'Scenic',
  community: 'Community',
}

export const categorySectionTitleMap: Record<CameraCategory, string> = {
  traffic: 'Traffic & Highways',
  resort: 'Ski Resorts',
  scenic: 'Scenic Views',
  community: 'Community & Town',
}

export const primaryTagGroups: CameraTagGroup[] = ['road', 'resort', 'location']
export const technicalTagGroups: CameraTagGroup[] = ['priority', 'view', 'provider']

const categoryTagMap: Record<Camera['category'], CameraTag> = {
  traffic: 'traffic',
  resort: 'resort',
  scenic: 'scenic',
  community: 'community',
}

const priorityTagMap: Record<Camera['priority'], CameraTag> = {
  critical: 'critical',
  high: 'high_priority',
  normal: 'normal_priority',
}

const priorityRankMap: Record<CameraPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
}

const feedKindTagMap: Record<Camera['feed']['kind'], CameraTag> = {
  hls: 'hls',
  iframe: 'iframe',
  snapshot: 'snapshot',
}

const providerTagMap: Record<string, CameraTag | undefined> = {
  caltrans: 'caltrans',
  ndot: 'ndot',
  alertcalifornia: 'alertcalifornia',
  brownrice: 'brownrice',
  ozolio: 'ozolio',
  hdontap: 'hdontap',
  youtube: 'youtube',
  sugarbowl: 'sugar_bowl_page',
}

export function matchesAreaFilter(camera: Camera, areaFilter: AreaFilter) {
  if (areaFilter === 'all') {
    return true
  }

  return camera.region === areaFilter
}

export function matchesCategoryFilter(camera: Camera, categoryFilter: CategoryFilter) {
  if (categoryFilter === 'all') {
    return true
  }

  return camera.category === categoryFilter
}

export function getRegionFilterOptions(cameraList: Camera[]): RegionFilterOption[] {
  const counts: Record<CameraRegion, number> = {
    truckee: 0,
    other: 0,
    nevada: 0,
    'south-lake': 0,
    sierra: 0,
  }

  for (const camera of cameraList) {
    counts[camera.region] += 1
  }

  const orderedRegions: CameraRegion[] = ['truckee', 'other', 'nevada', 'south-lake', 'sierra']
  return [
    { value: 'all', label: areaFilterLabelMap.all, count: cameraList.length },
    ...orderedRegions
      .filter((region) => counts[region] > 0)
      .map((region) => ({
        value: region as AreaFilter,
        label: areaFilterLabelMap[region],
        count: counts[region],
      })),
  ]
}

export function getCategoryCounts(cameraList: Camera[]): Record<CategoryFilter, number> {
  const counts: Record<CategoryFilter, number> = {
    all: cameraList.length,
    traffic: 0,
    resort: 0,
    scenic: 0,
    community: 0,
  }

  for (const camera of cameraList) {
    counts[camera.category] += 1
  }

  return counts
}

function uniqueTags(tags: CameraTag[]) {
  return [...new Set(tags)]
}

export function getCameraFilterTags(camera: Camera): CameraTag[] {
  const derivedTags: CameraTag[] = [
    categoryTagMap[camera.category],
    priorityTagMap[camera.priority],
    feedKindTagMap[camera.feed.kind],
  ]

  const providerTag = providerTagMap[camera.source.provider]
  if (providerTag) {
    derivedTags.push(providerTag)
  }

  if (camera.region === 'truckee') {
    derivedTags.push('truckee')
  }

  if (camera.region === 'south-lake') {
    derivedTags.push('south_lake')
  }

  if (camera.region === 'nevada') {
    derivedTags.push('nevada')
  }

  if (camera.region === 'sierra') {
    derivedTags.push('sierra')
  }

  return uniqueTags([...camera.tags, ...derivedTags])
}

export function getCameraTagLabel(tag: CameraTag) {
  return cameraTagDefinitions[tag].label
}

export function getCameraTagCounts(cameraList: Camera[]): Record<CameraTag, number> {
  const allTags = Object.keys(cameraTagDefinitions) as CameraTag[]
  const counts = Object.fromEntries(allTags.map((tag) => [tag, 0])) as Record<CameraTag, number>

  for (const camera of cameraList) {
    const tags = getCameraFilterTags(camera)
    for (const tag of tags) {
      counts[tag] += 1
    }
  }

  return counts
}

export function getCameraTagGroups(cameraList: Camera[]): CameraTagGroupOptions[] {
  const tagCounts = getCameraTagCounts(cameraList)
  const allTags = Object.keys(cameraTagDefinitions) as CameraTag[]

  return cameraTagGroupOrder
    .map((group) => {
      const tags = allTags
        .filter((tag) => cameraTagDefinitions[tag].group === group && tagCounts[tag] > 0)
        .map((tag) => ({
          tag,
          label: getCameraTagLabel(tag),
          count: tagCounts[tag],
        }))

      return {
        group,
        label: cameraTagGroupLabelMap[group],
        tags,
      }
    })
    .filter((group) => group.tags.length > 0)
}

export function matchesTagFilter(
  camera: Camera,
  selectedTags: CameraTag[],
  tagFilterMode: TagFilterMode,
) {
  if (selectedTags.length === 0) {
    return true
  }

  const cameraTagSet = new Set(getCameraFilterTags(camera))
  if (tagFilterMode === 'any') {
    return selectedTags.some((tag) => cameraTagSet.has(tag))
  }

  return selectedTags.every((tag) => cameraTagSet.has(tag))
}

export function getCameraSearchHaystack(camera: Camera) {
  const tagText = getCameraFilterTags(camera)
    .map((tag) => getCameraTagLabel(tag))
    .join(' ')

  return `${camera.name} ${camera.area} ${tagText}`.toLowerCase()
}

export function getCameraSearchMatchRank(camera: Camera, query: string) {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) {
    return 0
  }

  const cameraName = camera.name.toLowerCase()
  const areaName = camera.area.toLowerCase()
  const tagLabels = getCameraFilterTags(camera).map((tag) => getCameraTagLabel(tag).toLowerCase())

  if (cameraName === normalizedQuery) {
    return 0
  }

  if (cameraName.startsWith(normalizedQuery)) {
    return 1
  }

  if (cameraName.includes(normalizedQuery)) {
    return 2
  }

  if (areaName === normalizedQuery) {
    return 3
  }

  if (areaName.startsWith(normalizedQuery)) {
    return 4
  }

  if (areaName.includes(normalizedQuery)) {
    return 5
  }

  if (tagLabels.some((tagLabel) => tagLabel === normalizedQuery)) {
    return 6
  }

  if (tagLabels.some((tagLabel) => tagLabel.startsWith(normalizedQuery))) {
    return 7
  }

  if (tagLabels.some((tagLabel) => tagLabel.includes(normalizedQuery))) {
    return 8
  }

  return 99
}

export function isWorkingCamera(camera: Camera) {
  return camera.health === 'live'
}

export function getCameraPrioritySortRank(camera: Camera) {
  return priorityRankMap[camera.priority]
}

export function getCameraStatusSortRank(
  camera: Camera,
  runtimeStatusById: Record<string, StreamRuntimeStatus>,
) {
  const runtimeStatus = runtimeStatusById[camera.id]

  if (runtimeStatus === 'error') {
    return 5
  }

  if (camera.health === 'offline') {
    return 4
  }

  if (camera.health === 'unverified') {
    return 3
  }

  if (camera.health === 'degraded') {
    return 2
  }

  if (runtimeStatus === 'loading') {
    return 1
  }

  return 0
}

export function getCameraPreviewImage(camera: Camera) {
  if (camera.feed.kind === 'snapshot') {
    return camera.feed.imageUrl
  }

  return camera.feed.posterUrl
}

export { cameras }
