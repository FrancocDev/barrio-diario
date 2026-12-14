import {
  BUCKETS,
  BUCKET_HINTS,
  BUCKET_LABELS,
  type Bucket,
  type Weights,
} from '../lib/scoring'

type Props = {
  weights: Weights
  onChange: (next: Weights) => void
}

export function PriorityControls({ weights, onChange }: Props) {
  const setWeight = (bucket: Bucket, value: number) => {
    onChange({ ...weights, [bucket]: value })
  }

  return (
    <section className="panel-block" aria-labelledby="priorities-heading">
      <div className="panel-block-head">
        <h2 id="priorities-heading">What matters to you?</h2>
        <p>Slide priorities up for needs you care about. Zero means ignore that category.</p>
      </div>
      <ul className="priority-list">
        {BUCKETS.map((bucket) => (
          <li key={bucket}>
            <div className="priority-row">
              <div>
                <label htmlFor={`weight-${bucket}`}>{BUCKET_LABELS[bucket]}</label>
                <span className="hint">{BUCKET_HINTS[bucket]}</span>
              </div>
              <output htmlFor={`weight-${bucket}`}>{weights[bucket].toFixed(1)}</output>
            </div>
            <input
              id={`weight-${bucket}`}
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={weights[bucket]}
              onChange={(event) => setWeight(bucket, Number(event.target.value))}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
