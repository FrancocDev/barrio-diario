import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Amenity = {
  properties: {
    buckets: string[]
    barrioId: string | null
  }
}

describe('shipped dataset', () => {
  it('includes scored barrios and classified amenities', () => {
    const barriosPath = resolve(process.cwd(), 'public/data/barrios.geojson')
    const amenitiesPath = resolve(process.cwd(), 'public/data/amenities.geojson')
    const barrios = JSON.parse(readFileSync(barriosPath, 'utf8'))
    const amenities = JSON.parse(readFileSync(amenitiesPath, 'utf8')) as {
      features: Amenity[]
    }

    expect(barrios.features.length).toBeGreaterThanOrEqual(8)
    expect(amenities.features.length).toBeGreaterThan(100)
    expect(barrios.meta.city).toBe('Buenos Aires')

    for (const feature of barrios.features) {
      expect(feature.properties.overall).toBeGreaterThanOrEqual(0)
      expect(feature.properties.overall).toBeLessThanOrEqual(100)
      expect(feature.properties.areaKm2).toBeGreaterThan(0)
    }

    const withBarrio = amenities.features.filter((f) => f.properties.barrioId)
    expect(withBarrio.length).toBeGreaterThan(50)
    expect(amenities.features.every((f) => f.properties.buckets.length > 0)).toBe(
      true,
    )
  })
})
