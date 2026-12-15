import { describe, expect, it } from 'vitest'
import { getLatestAvailableWeatherDay } from '@/hooks/useLocalWeather'

describe('getLatestAvailableWeatherDay', () => {
  it('skips the latest date when every NASA POWER field is missing', () => {
    const result = getLatestAvailableWeatherDay([
      { date: '2026-12-14', T2M: 21.5, RH2M: 67 },
      { date: '2026-12-15', T2M: null, RH2M: null, WS2M: null, ALLSKY_SFC_SW_DWN: null },
    ])

    expect(result).toEqual({ date: '2026-12-14', T2M: 21.5, RH2M: 67 })
  })

  it('returns null when the series has no valid observations', () => {
    expect(getLatestAvailableWeatherDay([{ date: '2026-12-15', T2M: null }])).toBeNull()
  })
})
