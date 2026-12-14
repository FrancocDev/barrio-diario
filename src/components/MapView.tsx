import type { FeatureCollection } from 'geojson'
import {
  Map as MapLibreMap,
  NavigationControl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from 'maplibre-gl'
import { useEffect, useRef } from 'react'
import '../lib/maplibreWorker'
import {
  compositeScore,
  scoreColor,
  type Weights,
} from '../lib/scoring'
import type { AmenitiesCollection, BarriosCollection } from '../lib/types'
import 'maplibre-gl/dist/maplibre-gl.css'

type Props = {
  barrios: BarriosCollection
  amenities: AmenitiesCollection
  weights: Weights
  selectedId: string | null
  compareId: string | null
  showAmenities: boolean
  onSelect: (id: string) => void
}

const BASEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'

function withLiveScores(
  barrios: BarriosCollection,
  weights: Weights,
): BarriosCollection {
  return {
    ...barrios,
    features: barrios.features.map((feature) => {
      const overall = compositeScore(feature.properties.scores, weights)
      return {
        ...feature,
        properties: {
          ...feature.properties,
          overall,
          fill: scoreColor(overall),
        },
      }
    }),
  }
}

export function MapView({
  barrios,
  amenities,
  weights,
  selectedId,
  compareId,
  showAmenities,
  onSelect,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new MapLibreMap({
      container: containerRef.current,
      style: BASEMAP_STYLE,
      center: [-58.425, -34.575],
      zoom: 12.2,
      attributionControl: { compact: true },
    })
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    mapRef.current = map

    const addAppLayers = () => {
      if (map.getSource('barrios')) return

      map.addSource('barrios', {
        type: 'geojson',
        data: withLiveScores(barrios, weights),
      })
      map.addSource('amenities', {
        type: 'geojson',
        data: amenities,
      })

      map.addLayer({
        id: 'barrios-fill',
        type: 'fill',
        source: 'barrios',
        paint: {
          'fill-color': ['get', 'fill'],
          'fill-opacity': [
            'case',
            ['==', ['get', 'id'], selectedId ?? ''],
            0.72,
            ['==', ['get', 'id'], compareId ?? ''],
            0.58,
            0.42,
          ],
        },
      })
      map.addLayer({
        id: 'barrios-outline',
        type: 'line',
        source: 'barrios',
        paint: {
          'line-color': '#0B1F2A',
          'line-width': [
            'case',
            ['==', ['get', 'id'], selectedId ?? ''],
            2.6,
            ['==', ['get', 'id'], compareId ?? ''],
            2.2,
            1.1,
          ],
          'line-opacity': 0.85,
        },
      })
      map.addLayer({
        id: 'amenities-dots',
        type: 'circle',
        source: 'amenities',
        layout: { visibility: showAmenities ? 'visible' : 'none' },
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            1.2,
            14,
            3.2,
          ],
          'circle-color': '#0B1F2A',
          'circle-opacity': 0.35,
          'circle-stroke-width': 0,
        },
      })

      map.on('click', 'barrios-fill', (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0]
        const id = feature?.properties?.id
        if (typeof id === 'string') onSelectRef.current(id)
      })
      map.on('mouseenter', 'barrios-fill', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'barrios-fill', () => {
        map.getCanvas().style.cursor = ''
      })
    }

    map.on('load', addAppLayers)
    // Style swaps can re-fire load; also handle already-loaded style.
    if (map.isStyleLoaded()) addAppLayers()

    return () => {
      map.remove()
      mapRef.current = null
    }
    // Mount once; live updates happen in the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const source = map.getSource('barrios') as GeoJSONSource | undefined
    source?.setData(
      withLiveScores(barrios, weights) as unknown as FeatureCollection,
    )
  }, [barrios, weights])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.getLayer('barrios-fill')) return
    map.setPaintProperty('barrios-fill', 'fill-opacity', [
      'case',
      ['==', ['get', 'id'], selectedId ?? ''],
      0.72,
      ['==', ['get', 'id'], compareId ?? ''],
      0.58,
      0.42,
    ])
    map.setPaintProperty('barrios-outline', 'line-width', [
      'case',
      ['==', ['get', 'id'], selectedId ?? ''],
      2.6,
      ['==', ['get', 'id'], compareId ?? ''],
      2.2,
      1.1,
    ])
  }, [selectedId, compareId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.getLayer('amenities-dots')) return
    map.setLayoutProperty(
      'amenities-dots',
      'visibility',
      showAmenities ? 'visible' : 'none',
    )
  }, [showAmenities])

  return <div className="map-shell" ref={containerRef} aria-label="Buenos Aires barrios map" />
}
