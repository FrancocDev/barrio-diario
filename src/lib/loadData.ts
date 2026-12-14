import { publicAssetUrl } from './publicUrl'
import type { AmenitiesCollection, BarriosCollection } from './types'

export class DataLoadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DataLoadError'
  }
}

export async function loadBarrios(): Promise<BarriosCollection> {
  const res = await fetch(publicAssetUrl('data/barrios.geojson'))
  if (!res.ok) {
    throw new DataLoadError(`Could not load barrios (${res.status})`)
  }
  return (await res.json()) as BarriosCollection
}

export async function loadAmenities(): Promise<AmenitiesCollection> {
  const res = await fetch(publicAssetUrl('data/amenities.geojson'))
  if (!res.ok) {
    throw new DataLoadError(`Could not load amenities (${res.status})`)
  }
  return (await res.json()) as AmenitiesCollection
}
