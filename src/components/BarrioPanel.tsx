import {
  BUCKETS,
  BUCKET_LABELS,
  compositeScore,
  scoreColor,
  scoreLabel,
  type Weights,
} from '../lib/scoring'
import type { AmenityFeature, BarrioFeature } from '../lib/types'

type Props = {
  barrio: BarrioFeature | null
  compare: BarrioFeature | null
  weights: Weights
  nearby: AmenityFeature[]
  compareMode: boolean
  onToggleCompare: () => void
  onClear: () => void
}

function ScoreMeter({ label, score }: { label: string; score: number }) {
  return (
    <div className="meter">
      <div className="meter-label">
        <span>{label}</span>
        <strong>{score.toFixed(0)}</strong>
      </div>
      <div className="meter-track" aria-hidden="true">
        <div
          className="meter-fill"
          style={{ width: `${Math.min(100, score)}%`, background: scoreColor(score) }}
        />
      </div>
    </div>
  )
}

export function BarrioPanel({
  barrio,
  compare,
  weights,
  nearby,
  compareMode,
  onToggleCompare,
  onClear,
}: Props) {
  if (!barrio) {
    return (
      <section className="panel-block empty-state" aria-live="polite">
        <h2>Pick a barrio</h2>
        <p>
          Tap a colored area on the map to see how walkable daily life looks —
          groceries, pharmacies, cafés, parks, schools, and care.
        </p>
      </section>
    )
  }

  const overall = compositeScore(barrio.properties.scores, weights)
  const compareOverall = compare
    ? compositeScore(compare.properties.scores, weights)
    : null

  return (
    <section className="panel-block" aria-labelledby="barrio-heading">
      <div className="panel-block-head barrio-head">
        <div>
          <p className="eyebrow">Selected barrio</p>
          <h2 id="barrio-heading">{barrio.properties.name}</h2>
          <p className="score-summary" style={{ color: scoreColor(overall) }}>
            {overall.toFixed(0)} · {scoreLabel(overall)}
          </p>
        </div>
        <div className="barrio-actions">
          <button type="button" className="ghost" onClick={onToggleCompare}>
            {compareMode ? 'Cancel compare' : 'Compare another'}
          </button>
          <button type="button" className="ghost" onClick={onClear}>
            Clear
          </button>
        </div>
      </div>

      {compareMode && !compare && (
        <p className="compare-hint" role="status">
          Now tap a second barrio on the map.
        </p>
      )}

      {compare && compareOverall !== null && (
        <div className="compare-card">
          <div>
            <span className="eyebrow">Versus</span>
            <strong>{compare.properties.name}</strong>
          </div>
          <div className="compare-scores">
            <span>{barrio.properties.name.slice(0, 3)} {overall.toFixed(0)}</span>
            <span aria-hidden="true">·</span>
            <span>{compare.properties.name.slice(0, 3)} {compareOverall.toFixed(0)}</span>
          </div>
        </div>
      )}

      <div className="meters">
        {BUCKETS.map((bucket) => (
          <ScoreMeter
            key={bucket}
            label={BUCKET_LABELS[bucket]}
            score={barrio.properties.scores[bucket]}
          />
        ))}
      </div>

      <div className="stats-grid">
        <div>
          <span className="eyebrow">Area</span>
          <strong>{barrio.properties.areaKm2.toFixed(1)} km²</strong>
        </div>
        <div>
          <span className="eyebrow">Mapped places</span>
          <strong>
            {BUCKETS.reduce((sum, b) => sum + barrio.properties.counts[b], 0)}
          </strong>
        </div>
      </div>

      <div className="nearby">
        <h3>Sample places inside</h3>
        {nearby.length === 0 ? (
          <p className="hint">No amenity points matched this outline.</p>
        ) : (
          <ul>
            {nearby.slice(0, 8).map((place, index) => (
              <li key={`${place.properties.name}-${index}`}>
                <strong>{place.properties.name}</strong>
                <span>{place.properties.category.replaceAll('_', ' ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
