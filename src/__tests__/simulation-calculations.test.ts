import { describe, expect, it } from 'vitest'
import { calculateScenarioScore } from '@/shared/simulation/calculations'

describe('calculateScenarioScore', () => {
  it('averages the initial yield and moisture scores', () => {
    expect(calculateScenarioScore(0, 4.5, 25)).toBe(50)
  })

  it('caps yield contribution at 100 and scales low moisture linearly', () => {
    expect(calculateScenarioScore(9, 4.5, 10)).toBe(75)
  })
})
