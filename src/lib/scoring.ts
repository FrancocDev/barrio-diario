export type Bucket =
  | 'grocery'
  | 'pharmacy'
  | 'cafe'
  | 'park'
  | 'school'
  | 'healthcare'

export type Weights = Record<Bucket, number>

export const BUCKETS: Bucket[] = [
  'grocery',
  'pharmacy',
  'cafe',
  'park',
  'school',
  'healthcare',
]

export const BUCKET_LABELS: Record<Bucket, string> = {
  grocery: 'Groceries',
  pharmacy: 'Pharmacies',
  cafe: 'Cafés',
  park: 'Parks & play',
  school: 'Schools',
  healthcare: 'Healthcare',
}

export const BUCKET_HINTS: Record<Bucket, string> = {
  grocery: 'Markets, greengrocers, bakeries',
  pharmacy: 'Pharmacies within a short walk',
  cafe: 'Coffee shops and cafés',
  park: 'Parks, plazas, recreation',
  school: 'Schools and learning places',
  healthcare: 'Clinics, doctors, hospitals',
}

export const DEFAULT_WEIGHTS: Weights = {
  grocery: 1.25,
  pharmacy: 1.15,
  cafe: 0.85,
  park: 1,
  school: 0.9,
  healthcare: 1.05,
}

export function compositeScore(
  scores: Record<Bucket, number>,
  weights: Weights,
): number {
  let total = 0
  let weightSum = 0
  for (const bucket of BUCKETS) {
    const w = weights[bucket]
    if (w <= 0) continue
    total += scores[bucket] * w
    weightSum += w
  }
  if (weightSum === 0) return 0
  return Math.round((total / weightSum) * 10) / 10
}

export function scoreColor(score: number): string {
  if (score >= 80) return '#1F7A6C'
  if (score >= 65) return '#3B9B88'
  if (score >= 50) return '#C9852A'
  if (score >= 35) return '#D1642E'
  return '#A33B2C'
}

export function scoreLabel(score: number): string {
  if (score >= 80) return 'Excellent daily coverage'
  if (score >= 65) return 'Strong for everyday life'
  if (score >= 50) return 'Workable, with gaps'
  if (score >= 35) return 'Thin on daily needs'
  return 'Sparse — plan longer trips'
}
