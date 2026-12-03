export type CameraTagGroup =
  | 'type'
  | 'priority'
  | 'region'
  | 'road'
  | 'resort'
  | 'location'
  | 'view'
  | 'provider'

type CameraTagDefinition = {
  label: string
  group: CameraTagGroup
}

export const cameraTagDefinitions = {
  traffic: { label: 'Traffic', group: 'type' },
  resort: { label: 'Ski Resort', group: 'type' },
  scenic: { label: 'Scenic', group: 'type' },
  community: { label: 'Community', group: 'type' },

  critical: { label: 'Critical', group: 'priority' },
  high_priority: { label: 'High Priority', group: 'priority' },
  normal_priority: { label: 'Normal Priority', group: 'priority' },

  truckee: { label: 'Truckee', group: 'region' },
  south_lake: { label: 'South Lake', group: 'region' },
  nevada: { label: 'Nevada', group: 'region' },
  sierra: { label: 'Sierra Foothills', group: 'region' },

  i80: { label: 'I-80', group: 'road' },
  hwy89: { label: 'Hwy 89', group: 'road' },
  hwy267: { label: 'Hwy 267', group: 'road' },
  hwy28: { label: 'Hwy 28', group: 'road' },
  us50: { label: 'US-50', group: 'road' },
  nv431: { label: 'NV-431 (Mt. Rose)', group: 'road' },
  nv28: { label: 'NV-28', group: 'road' },
  nv207: { label: 'NV-207 (Kingsbury)', group: 'road' },
  sr20: { label: 'SR-20', group: 'road' },
  sr49: { label: 'SR-49', group: 'road' },
  sr88: { label: 'SR-88', group: 'road' },
  highway: { label: 'Highway', group: 'road' },
  intersection: { label: 'Intersection', group: 'road' },
  summit: { label: 'Summit', group: 'road' },
  chain_control: { label: 'Chain Control', group: 'road' },
  ski_traffic: { label: 'Ski Traffic', group: 'road' },

  palisades: { label: 'Palisades', group: 'resort' },
  alpine_meadows: { label: 'Alpine Meadows', group: 'resort' },
  sugar_bowl: { label: 'Sugar Bowl', group: 'resort' },
  northstar: { label: 'Northstar', group: 'resort' },
  tahoe_donner: { label: 'Tahoe Donner', group: 'resort' },
  heavenly: { label: 'Heavenly', group: 'resort' },
  kirkwood: { label: 'Kirkwood', group: 'resort' },
  mt_rose: { label: 'Mt. Rose', group: 'resort' },
  boreal: { label: 'Boreal', group: 'resort' },
  sierra_at_tahoe: { label: 'Sierra-at-Tahoe', group: 'resort' },
  donner_ski_ranch: { label: 'Donner Ski Ranch', group: 'resort' },

  olympic_valley: { label: 'Olympic Valley', group: 'location' },
  tahoe_city: { label: 'Tahoe City', group: 'location' },
  kings_beach: { label: 'Kings Beach', group: 'location' },
  carnelian_bay: { label: 'Carnelian Bay', group: 'location' },
  homewood: { label: 'Homewood', group: 'location' },
  donner_lake: { label: 'Donner Lake', group: 'location' },
  donner_pass_road: { label: 'Donner Pass Rd', group: 'location' },
  northwoods: { label: 'Northwoods', group: 'location' },
  airport: { label: 'Airport', group: 'location' },
  downtown: { label: 'Downtown', group: 'location' },
  kingvale: { label: 'Kingvale', group: 'location' },
  soda_springs: { label: 'Soda Springs', group: 'location' },
  castle_peak: { label: 'Castle Peak', group: 'location' },
  brockway: { label: 'Brockway', group: 'location' },
  floriston: { label: 'Floriston', group: 'location' },
  echo_summit: { label: 'Echo Summit', group: 'location' },
  meyers: { label: 'Meyers', group: 'location' },
  incline_village: { label: 'Incline Village', group: 'location' },
  sand_harbor: { label: 'Sand Harbor', group: 'location' },
  spooner_summit: { label: 'Spooner Summit', group: 'location' },
  cave_rock: { label: 'Cave Rock', group: 'location' },
  kingsbury: { label: 'Kingsbury Grade', group: 'location' },
  verdi_reno: { label: 'Verdi / West Reno', group: 'location' },
  genoa: { label: 'Genoa', group: 'location' },
  colfax: { label: 'Colfax / Foothills', group: 'location' },
  fire_lookout: { label: 'Fire Lookout', group: 'location' },
  railcam: { label: 'Railcam', group: 'location' },
  snow_stake: { label: 'Snow Stake', group: 'location' },
  base_area: { label: 'Base Area', group: 'location' },
  village: { label: 'Village', group: 'location' },
  local_utility: { label: 'Local Utility', group: 'location' },

  hls: { label: 'HLS', group: 'view' },
  iframe: { label: 'Embed Player', group: 'view' },
  snapshot: { label: 'Snapshot', group: 'view' },

  caltrans: { label: 'Caltrans', group: 'provider' },
  ndot: { label: 'NDOT / NVRoads', group: 'provider' },
  alertcalifornia: { label: 'ALERTCalifornia', group: 'provider' },
  brownrice: { label: 'Brownrice', group: 'provider' },
  ozolio: { label: 'Ozolio', group: 'provider' },
  hdontap: { label: 'HDOnTap', group: 'provider' },
  youtube: { label: 'YouTube Live', group: 'provider' },
  sugar_bowl_page: { label: 'Sugar Bowl Page', group: 'provider' },
} as const satisfies Record<string, CameraTagDefinition>

export type CameraTag = keyof typeof cameraTagDefinitions

export const cameraTagGroupOrder: CameraTagGroup[] = [
  'type',
  'priority',
  'region',
  'road',
  'resort',
  'location',
  'view',
  'provider',
]

export const cameraTagGroupLabelMap: Record<CameraTagGroup, string> = {
  type: 'Type',
  priority: 'Priority',
  region: 'Region',
  road: 'Road',
  resort: 'Resort',
  location: 'Location',
  view: 'Feed Type',
  provider: 'Provider',
}
