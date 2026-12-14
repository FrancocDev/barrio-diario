import { useEffect, useMemo, useState } from 'react'
import { BarrioPanel } from './components/BarrioPanel'
import { MapView } from './components/MapView'
import { PriorityControls } from './components/PriorityControls'
import { DataLoadError, loadAmenities, loadBarrios } from './lib/loadData'
import { compositeScore, DEFAULT_WEIGHTS, type Weights } from './lib/scoring'
import type {
  AmenitiesCollection,
  AmenityFeature,
  BarriosCollection,
} from './lib/types'
import './App.css'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      barrios: BarriosCollection
      amenities: AmenitiesCollection
    }

export default function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [compareId, setCompareId] = useState<string | null>(null)
  const [compareMode, setCompareMode] = useState(false)
  const [showAmenities, setShowAmenities] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [barrios, amenities] = await Promise.all([
          loadBarrios(),
          loadAmenities(),
        ])
        if (!cancelled) {
          setLoadState({ status: 'ready', barrios, amenities })
        }
      } catch (error) {
        const message =
          error instanceof DataLoadError
            ? error.message
            : 'Something went wrong loading the map data.'
        if (!cancelled) setLoadState({ status: 'error', message })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selected = useMemo(() => {
    if (loadState.status !== 'ready' || !selectedId) return null
    return (
      loadState.barrios.features.find((f) => f.properties.id === selectedId) ??
      null
    )
  }, [loadState, selectedId])

  const compare = useMemo(() => {
    if (loadState.status !== 'ready' || !compareId) return null
    return (
      loadState.barrios.features.find((f) => f.properties.id === compareId) ??
      null
    )
  }, [loadState, compareId])

  const nearby: AmenityFeature[] = useMemo(() => {
    if (loadState.status !== 'ready' || !selectedId) return []
    return loadState.amenities.features
      .filter((f) => f.properties.barrioId === selectedId)
      .sort((a, b) => b.properties.confidence - a.properties.confidence)
  }, [loadState, selectedId])

  const ranking = useMemo(() => {
    if (loadState.status !== 'ready') return []
    return [...loadState.barrios.features]
      .map((feature) => ({
        id: feature.properties.id,
        name: feature.properties.name,
        overall: compositeScore(feature.properties.scores, weights),
      }))
      .sort((a, b) => b.overall - a.overall)
  }, [loadState, weights])

  const onSelect = (id: string) => {
    if (compareMode) {
      if (id === selectedId) return
      setCompareId(id)
      setCompareMode(false)
      return
    }
    setSelectedId(id)
    setCompareId(null)
  }

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-copy">
          <p className="brand">Barrio Diario</p>
          <h1>Where should you rent in Buenos Aires?</h1>
          <p className="lede">
            Compare barrios by the daily-life amenities that matter when you
            choose a place to live — not nightlife hype, just groceries,
            pharmacies, cafés, parks, schools, and care.
          </p>
        </div>
        <div className="hero-aside">
          <p className="data-note">
            Built on Overture Maps open data for central BA. Scores use amenity
            density per km² so larger barrios are not rewarded just for size.
          </p>
        </div>
      </header>

      <main className="workspace">
        <div className="map-column">
          {loadState.status === 'loading' && (
            <div className="map-overlay" role="status">
              <div className="spinner" aria-hidden="true" />
              <p>Loading barrio amenity data…</p>
            </div>
          )}
          {loadState.status === 'error' && (
            <div className="map-overlay error" role="alert">
              <h2>Couldn’t load the map data</h2>
              <p>{loadState.message}</p>
              <button type="button" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}
          {loadState.status === 'ready' && (
            <MapView
              barrios={loadState.barrios}
              amenities={loadState.amenities}
              weights={weights}
              selectedId={selectedId}
              compareId={compareId}
              showAmenities={showAmenities}
              onSelect={onSelect}
            />
          )}
          <div className="map-legend" aria-hidden="true">
            <span>Lower</span>
            <div className="legend-bar" />
            <span>Higher daily score</span>
          </div>
        </div>

        <aside className="side-panel">
          <div className="panel-toolbar">
            <label className="toggle">
              <input
                type="checkbox"
                checked={showAmenities}
                onChange={(event) => setShowAmenities(event.target.checked)}
              />
              Show amenity dots
            </label>
          </div>

          <BarrioPanel
            barrio={selected}
            compare={compare}
            weights={weights}
            nearby={nearby}
            compareMode={compareMode}
            onToggleCompare={() => {
              if (!selectedId) return
              setCompareMode((value) => !value)
              if (compareMode) setCompareId(null)
            }}
            onClear={() => {
              setSelectedId(null)
              setCompareId(null)
              setCompareMode(false)
            }}
          />

          <PriorityControls weights={weights} onChange={setWeights} />

          {ranking.length > 0 && (
            <section className="panel-block" aria-labelledby="ranking-heading">
              <div className="panel-block-head">
                <h2 id="ranking-heading">Live ranking</h2>
                <p>Updates as you change priorities.</p>
              </div>
              <ol className="ranking">
                {ranking.map((item, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={item.id === selectedId ? 'active' : undefined}
                      onClick={() => onSelect(item.id)}
                    >
                      <span className="rank-index">{index + 1}</span>
                      <span className="rank-name">{item.name}</span>
                      <span className="rank-score">{item.overall.toFixed(0)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </main>

      <footer className="site-footer">
        <p>
          Data © Overture Maps Foundation contributors · Basemap OpenFreeMap /
          OpenStreetMap · Not affiliated with Valid.
        </p>
      </footer>
    </div>
  )
}
