import type {
  Feature,
  FeatureCollection,
  MultiPolygon,
  Point,
  Polygon,
} from 'geojson'
import type { Bucket } from './scoring'

export type BarrioProps = {
  id: string
  name: string
  areaKm2: number
  counts: Record<Bucket, number>
  density: Record<Bucket, number>
  scores: Record<Bucket, number>
  overall: number
}

export type AmenityProps = {
  name: string
  buckets: Bucket[]
  category: string
  confidence: number
  barrioId: string | null
}

export type BarrioFeature = Feature<Polygon | MultiPolygon, BarrioProps>
export type AmenityFeature = Feature<Point, AmenityProps>

export type BarriosCollection = FeatureCollection<
  Polygon | MultiPolygon,
  BarrioProps
> & {
  meta: {
    city: string
    source: string
    bbox: [number, number, number, number]
    buckets: Bucket[]
    defaultWeights: Record<Bucket, number>
    targetsPerKm2: Record<Bucket, number>
  }
}

export type AmenitiesCollection = FeatureCollection<Point, AmenityProps>
