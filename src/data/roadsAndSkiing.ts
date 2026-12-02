import { cameras } from './cameras'
import type { Camera } from './cameraModel'

export type GuideFocus = 'roads' | 'skiing'

type CaltransRouteNumber = '80' | '50'

type RoadCorridorDefinition = {
  id: string
  routeLabel: string
  name: string
  span: string
  caltransRoute?: CaltransRouteNumber
  cameraIds: string[]
}

type ResortDefinition = {
  id: string
  name: string
  area: string
  accessLabel: string
  caltransRoute?: CaltransRouteNumber
  cameraIds: string[]
  accessCameraIds: string[]
}

export type RoadCorridor = Omit<RoadCorridorDefinition, 'cameraIds'> & {
  cameras: Camera[]
}

export type SkiResort = Omit<ResortDefinition, 'cameraIds' | 'accessCameraIds'> & {
  cameras: Camera[]
  accessCameras: Camera[]
}

// Camera order within each corridor follows the direction given in `span`.
const roadCorridorDefinitions: RoadCorridorDefinition[] = [
  {
    id: 'i80',
    routeLabel: 'I-80',
    name: 'Donner Pass',
    span: 'Kingvale → Floriston, west to east',
    caltransRoute: '80',
    cameraIds: [
      'caltrans_80_kingvale_eb',
      'caltrans_80_kingvale_wb',
      'caltrans_80_sodasprings_eb',
      'caltrans_80_castlepeak',
      'caltrans_80_donnersummit',
      'caltrans_80_donnerlake',
      'i80westtruckee',
      'caltrans_80_old_ag_station',
      'caltrans_80_hwy89',
      'caltrans_80_hwy267',
      'caltrans_80_truckeescales',
      'caltrans_80_floriston',
    ],
  },
  {
    id: 'hwy89',
    routeLabel: 'Hwy 89',
    name: 'Truckee to Tahoe City',
    span: 'West River St → Tahoe City Wye, north to south',
    cameraIds: [
      'caltrans_89_westriver',
      'caltrans_89_palisades_entrance',
      'caltrans_89_alpine_meadows',
      'tahoetopia_river_ranch',
      'caltrans_89_28_wye',
    ],
  },
  {
    id: 'hwy267',
    routeLabel: 'Hwy 267',
    name: 'Truckee to Kings Beach',
    span: 'Truckee Bypass → Brockway Summit, north to south',
    cameraIds: ['caltrans_267_truckee_bypass', 'caltrans_267_northstar', 'caltrans_267_brockway'],
  },
  {
    id: 'hwy28',
    routeLabel: 'Hwy 28',
    name: 'North Shore',
    span: 'Dollar Point → Kings Beach, west to east',
    cameraIds: ['caltrans_28_dollar_point', 'caltrans_28_kings_beach'],
  },
  {
    id: 'us50',
    routeLabel: 'US-50',
    name: 'Echo Summit to South Lake',
    span: 'Sierra-at-Tahoe Rd → Ski Run Blvd, west to east',
    caltransRoute: '50',
    cameraIds: [
      'caltrans_50_sierra_eb',
      'caltrans_50_echo_summit',
      'caltrans_50_meyers',
      'caltrans_50_hwy89_y',
      'welhomeshop1',
      'caltrans_50_ski_run',
    ],
  },
  {
    id: 'truckee-streets',
    routeLabel: 'Local',
    name: 'Truckee town streets',
    span: 'Donner Pass Rd, Northwoods Blvd, downtown',
    cameraIds: [
      'communityinkdonnerpass',
      'communityinkvillager1',
      'communityinkhwy89',
      'communityink2',
      'communityinkcalinorthwood',
      'tahoetopia_downtown_truckee',
    ],
  },
]

// North Lake resorts first, then South Lake.
const resortDefinitions: ResortDefinition[] = [
  {
    id: 'palisades',
    name: 'Palisades Tahoe',
    area: 'Olympic Valley & Alpine Meadows',
    accessLabel: 'Hwy 89 from I-80',
    cameraIds: [
      'palisades_base_6200',
      'palisades_gold_coast',
      'palisades_siberia',
      'palisades_alpine_base',
      'palisades_alpine_chalet',
    ],
    accessCameraIds: [
      'caltrans_80_hwy89',
      'caltrans_89_westriver',
      'caltrans_89_palisades_entrance',
      'caltrans_89_alpine_meadows',
      'tahoetopia_river_ranch',
    ],
  },
  {
    id: 'northstar',
    name: 'Northstar',
    area: 'Truckee',
    accessLabel: 'Hwy 267 from I-80',
    cameraIds: ['northstar_pluto', 'northstar_snow_stake', 'northstar_village_midmountain'],
    accessCameraIds: [
      'caltrans_80_hwy267',
      'caltrans_267_truckee_bypass',
      'caltrans_267_northstar',
    ],
  },
  {
    id: 'sugar-bowl',
    name: 'Sugar Bowl',
    area: 'Donner Summit',
    accessLabel: 'I-80 over Donner Summit',
    caltransRoute: '80',
    cameraIds: ['sugarbowl_mt_disney', 'sugarbowl_judah_lodge'],
    accessCameraIds: [
      'caltrans_80_kingvale_eb',
      'caltrans_80_sodasprings_eb',
      'caltrans_80_donnersummit',
    ],
  },
  {
    id: 'tahoe-donner',
    name: 'Tahoe Donner',
    area: 'Truckee',
    accessLabel: 'Donner Pass Rd to Northwoods Blvd',
    cameraIds: ['tahoedonner_downhill', 'tahoedonner_cross_country'],
    accessCameraIds: ['communityink2', 'communityinkcalinorthwood'],
  },
  {
    id: 'mt-rose',
    name: 'Mt. Rose',
    area: 'Mt. Rose Hwy',
    accessLabel: 'Hwy 267 to Kings Beach, then Hwy 28',
    cameraIds: ['mt_rose_summit', 'mt_rose_main_lodge'],
    accessCameraIds: ['caltrans_267_brockway', 'caltrans_28_kings_beach'],
  },
  {
    id: 'heavenly',
    name: 'Heavenly',
    area: 'South Lake Tahoe',
    accessLabel: 'US-50 to Ski Run Blvd',
    caltransRoute: '50',
    cameraIds: ['heavenly_tram', 'heavenly_dipper', 'heavenly_east_peak'],
    accessCameraIds: ['caltrans_50_echo_summit', 'caltrans_50_hwy89_y', 'caltrans_50_ski_run'],
  },
  {
    id: 'kirkwood',
    name: 'Kirkwood',
    area: 'Carson Pass',
    accessLabel: 'US-50 to Meyers, then Hwy 89 and Hwy 88',
    caltransRoute: '50',
    cameraIds: ['kirkwood_red_cliffs'],
    accessCameraIds: ['caltrans_50_echo_summit', 'caltrans_50_meyers'],
  },
]

const cameraById = new Map(cameras.map((camera) => [camera.id, camera]))

function resolveCameras(cameraIds: string[]): Camera[] {
  return cameraIds.flatMap((cameraId) => {
    const camera = cameraById.get(cameraId)
    if (!camera) {
      if (import.meta.env.DEV) {
        console.warn(`roadsAndSkiing: unknown camera id "${cameraId}"`)
      }
      return []
    }
    return [camera]
  })
}

export const roadCorridors: RoadCorridor[] = roadCorridorDefinitions
  .map(({ cameraIds, ...corridor }) => ({ ...corridor, cameras: resolveCameras(cameraIds) }))
  .filter((corridor) => corridor.cameras.length > 0)

export const skiResorts: SkiResort[] = resortDefinitions
  .map(({ cameraIds, accessCameraIds, ...resort }) => ({
    ...resort,
    cameras: resolveCameras(cameraIds),
    accessCameras: resolveCameras(accessCameraIds),
  }))
  .filter((resort) => resort.cameras.length > 0)

const placedCameraIds = new Set([
  ...roadCorridors.flatMap((corridor) => corridor.cameras.map((camera) => camera.id)),
  ...skiResorts.flatMap((resort) => resort.cameras.map((camera) => camera.id)),
])

export const unplacedCameras: Camera[] = cameras.filter(
  (camera) => !placedCameraIds.has(camera.id),
)

function uniqueCameras(cameraList: Camera[]) {
  const seen = new Set<string>()
  return cameraList.filter((camera) => {
    if (seen.has(camera.id)) {
      return false
    }
    seen.add(camera.id)
    return true
  })
}

export const roadsLightboxOrder: Camera[] = uniqueCameras([
  ...roadCorridors.flatMap((corridor) => corridor.cameras),
  ...unplacedCameras,
])

export const skiingLightboxOrder: Camera[] = uniqueCameras(
  skiResorts.flatMap((resort) => [...resort.cameras, ...resort.accessCameras]),
)
