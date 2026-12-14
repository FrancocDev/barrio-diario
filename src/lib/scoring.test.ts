import { describe, expect, it } from 'vitest'
import {
  compositeScore,
  DEFAULT_WEIGHTS,
  scoreColor,
  scoreLabel,
  type Weights,
} from './scoring'

describe('compositeScore', () => {
  it('weights buckets and rounds to one decimal', () => {
    const scores = {
      grocery: 80,
      pharmacy: 60,
      cafe: 40,
      park: 50,
      school: 70,
      healthcare: 90,
    }
    const equal: Weights = {
      grocery: 1,
      pharmacy: 1,
      cafe: 1,
      park: 1,
      school: 1,
      healthcare: 1,
    }
    expect(compositeScore(scores, equal)).toBe(65)
  })

  it('ignores zero-weight buckets', () => {
    const scores = {
      grocery: 100,
      pharmacy: 0,
      cafe: 0,
      park: 0,
      school: 0,
      healthcare: 0,
    }
    const weights: Weights = {
      ...DEFAULT_WEIGHTS,
      pharmacy: 0,
      cafe: 0,
      park: 0,
      school: 0,
      healthcare: 0,
      grocery: 2,
    }
    expect(compositeScore(scores, weights)).toBe(100)
  })
})

describe('score helpers', () => {
  it('maps score bands to labels and colors', () => {
    expect(scoreLabel(85)).toMatch(/Excellent/i)
    expect(scoreLabel(40)).toMatch(/Thin/i)
    expect(scoreColor(90)).toBe('#0F7A6B')
    expect(scoreColor(20)).toBe('#8F3B4A')
  })
})
