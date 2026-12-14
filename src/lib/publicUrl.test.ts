import { describe, expect, it } from 'vitest'
import { publicAssetUrl } from './publicUrl'

describe('publicAssetUrl', () => {
  it('resolves under a project Pages subpath with relative BASE_URL', () => {
    expect(
      publicAssetUrl(
        'data/barrios.geojson',
        './',
        'https://francocdev.github.io/barrio-diario/',
      ),
    ).toBe('https://francocdev.github.io/barrio-diario/data/barrios.geojson')
  })

  it('resolves under an absolute project BASE_URL', () => {
    expect(
      publicAssetUrl(
        '/data/amenities.geojson',
        '/barrio-diario/',
        'https://francocdev.github.io/barrio-diario/',
      ),
    ).toBe('https://francocdev.github.io/barrio-diario/data/amenities.geojson')
  })

  it('resolves on a root host', () => {
    expect(
      publicAssetUrl('data/barrios.geojson', './', 'https://example.com/'),
    ).toBe('https://example.com/data/barrios.geojson')
  })
})
