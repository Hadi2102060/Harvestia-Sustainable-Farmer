import { describe, expect, it } from 'vitest'
import {
  normalizeModisNDVI,
  normalizeGpmHalfHourlyPrecipitation,
  normalizePowerPrecipitation,
  normalizePowerRootZoneWetness,
  normalizeSmapRootZone,
} from '../../supabase/functions/nasa-data/normalizers'

describe('NASA data normalizers', () => {
  it('scales MODIS NDVI and excludes fill values and poor-quality pixels', () => {
    const result = normalizeModisNDVI([
      { calendar_date: '2026-09-30', band: '250m_16_days_NDVI', data: [6000] },
      { calendar_date: '2026-09-30', band: '250m_16_days_pixel_reliability', data: [0] },
      { calendar_date: '2026-10-16', band: '250m_16_days_NDVI', data: [4000] },
      { calendar_date: '2026-10-16', band: '250m_16_days_pixel_reliability', data: [2] },
      { calendar_date: '2026-11-01', band: '250m_16_days_NDVI', data: [-3000] },
    ])

    expect(result.ndvi_values).toEqual([{ date: '2026-09-30', ndvi: 0.6 }])
    expect(result.average_ndvi).toBe(0.6)
  })

  it('converts valid NASA POWER root-zone wetness fractions to percentages', () => {
    expect(normalizePowerRootZoneWetness([
      { date: '2026-12-01', GWETROOT: 0.5 },
      { date: '2026-12-02', GWETROOT: -999 },
      { date: '2026-12-03', GWETROOT: 0.7 },
    ])).toEqual({
      soil_moisture_levels: [
        { date: '2026-12-01', moisture_fraction: 0.5, moisture_percent: 50 },
        { date: '2026-12-03', moisture_fraction: 0.7, moisture_percent: 70 },
      ],
      average_moisture: 60,
    })
  })

  it('drops fill values from corrected precipitation data', () => {
    expect(normalizePowerPrecipitation([
      { date: '2026-12-01', PRECTOTCORR: 2.5 },
      { date: '2026-12-02', PRECTOTCORR: -999 },
    ])).toEqual({
      precipitation_data: [{ date: '2026-12-01', precipitation_mm: 2.5 }],
      monthly_total: 2.5,
    })
  })

  it('normalizes SMAP root-zone volumetric moisture and rejects fill values', () => {
    expect(normalizeSmapRootZone({
      domain: { axes: { t: { values: ['2026-12-01T00:00:00Z', '2026-12-01T03:00:00Z', '2026-12-01T06:00:00Z'] } } },
      ranges: {
        'Geophysical_Data/sm_rootzone': { values: [0.25, -9999, 0.4] },
      },
    })).toEqual({
      soil_moisture_levels: [
        { date: '2026-12-01T00:00:00.000Z', moisture_fraction: 0.25, moisture_percent: 25 },
        { date: '2026-12-01T06:00:00.000Z', moisture_fraction: 0.4, moisture_percent: 40 },
      ],
      average_moisture: 32.5,
    })
  })

  it('aggregates GPM half-hourly precipitation rates into daily millimeter totals', () => {
    expect(normalizeGpmHalfHourlyPrecipitation({
      domain: { axes: { t: { values: ['2026-12-01T00:00:00Z', '2026-12-01T00:30:00Z', '2026-12-02T00:00:00Z'] } } },
      ranges: {
        'Grid/precipitation': { values: [2, 4, -9999.9] },
      },
    })).toEqual({
      precipitation_data: [{ date: '2026-12-01', precipitation_mm: 3 }],
      monthly_total: 3,
    })
  })
})
