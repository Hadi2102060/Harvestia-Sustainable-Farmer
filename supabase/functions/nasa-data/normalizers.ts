export interface PowerDailyRow extends Record<string, number | string | null> {
  date: string
}

interface CoverageAxis {
  values?: unknown[]
}

interface CoverageRange {
  values?: unknown[]
}

interface PointCoverage {
  domain?: {
    axes?: Record<string, CoverageAxis>
  }
  ranges?: Record<string, CoverageRange>
}

interface ModisSubsetItem {
  calendar_date?: string
  band?: string
  data?: number[]
}

export function normalizeModisNDVI(subset: ModisSubsetItem[]) {
  const points = new Map<string, { rawNDVI?: number; reliability?: number }>()
  for (const item of subset) {
    if (!item.calendar_date || !Array.isArray(item.data)) continue
    const point = points.get(item.calendar_date) ?? {}
    if (item.band === '250m_16_days_NDVI') point.rawNDVI = item.data[0]
    if (item.band === '250m_16_days_pixel_reliability') point.reliability = item.data[0]
    points.set(item.calendar_date, point)
  }

  const ndvi_values = Array.from(points.entries())
    .filter(([, point]) =>
      typeof point.rawNDVI === 'number' &&
      point.rawNDVI >= -2000 &&
      point.rawNDVI <= 10000 &&
      (point.reliability === undefined || point.reliability <= 1)
    )
    .map(([date, point]) => ({
      date,
      ndvi: (point.rawNDVI as number) * 0.0001,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    ndvi_values,
    average_ndvi: ndvi_values.length
      ? ndvi_values.reduce((sum, point) => sum + point.ndvi, 0) / ndvi_values.length
      : null,
  }
}

export function normalizePowerRootZoneWetness(rows: PowerDailyRow[]) {
  const soil_moisture_levels = rows
    .filter((row) => typeof row.GWETROOT === 'number' && row.GWETROOT >= 0 && row.GWETROOT <= 1)
    .map((row) => ({
      date: row.date,
      moisture_fraction: row.GWETROOT as number,
      moisture_percent: (row.GWETROOT as number) * 100,
    }))

  return {
    soil_moisture_levels,
    average_moisture: soil_moisture_levels.length
      ? soil_moisture_levels.reduce((sum, point) => sum + point.moisture_percent, 0) / soil_moisture_levels.length
      : null,
  }
}

export function normalizePowerPrecipitation(rows: PowerDailyRow[]) {
  const precipitation_data = rows
    .filter((row) => typeof row.PRECTOTCORR === 'number' && row.PRECTOTCORR >= 0)
    .map((row) => ({
      date: row.date,
      precipitation_mm: row.PRECTOTCORR as number,
    }))

  return {
    precipitation_data,
    monthly_total: precipitation_data.slice(-30).reduce((sum, point) => sum + point.precipitation_mm, 0),
  }
}

function flattenValues(values: unknown[]): unknown[] {
  return values.flatMap((value) => Array.isArray(value) ? flattenValues(value) : [value])
}

function getPointSeries(coverage: PointCoverage, variable: string) {
  const ranges = Object.entries(coverage.ranges ?? {})
  const range = coverage.ranges?.[variable] ??
    ranges.find(([name]) => name.endsWith(`/${variable.split('/').pop()}`))?.[1]
  const axes = Object.entries(coverage.domain?.axes ?? {})
  const timeAxis = axes.find(([name, axis]) =>
    /^(t|time)$/i.test(name) || axis.values?.some((value) =>
      typeof value === 'string' && Number.isFinite(Date.parse(value))
    )
  )?.[1]

  if (!range?.values?.length || !timeAxis?.values?.length) return []
  const timestamps = flattenValues(timeAxis.values)
  const values = flattenValues(range.values)

  return timestamps.flatMap((timestamp, index) => {
    const value = values[index]
    if (typeof timestamp !== 'string' || typeof value !== 'number' || !Number.isFinite(value)) return []
    const parsedTimestamp = Date.parse(timestamp)
    if (!Number.isFinite(parsedTimestamp)) return []
    return [{ timestamp: new Date(parsedTimestamp).toISOString(), value }]
  }).sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}

export function normalizeSmapRootZone(coverage: PointCoverage) {
  const series = getPointSeries(coverage, 'Geophysical_Data/sm_rootzone')
  const soil_moisture_levels = series
    .filter((point) => point.value >= 0 && point.value <= 0.9)
    .map((point) => ({
      date: point.timestamp,
      moisture_fraction: point.value,
      moisture_percent: point.value * 100,
    }))

  return {
    soil_moisture_levels,
    average_moisture: soil_moisture_levels.length
      ? soil_moisture_levels.reduce((sum, point) => sum + point.moisture_percent, 0) / soil_moisture_levels.length
      : null,
  }
}

export function normalizeGpmHalfHourlyPrecipitation(coverage: PointCoverage) {
  const series = getPointSeries(coverage, 'Grid/precipitation')
  const dailyTotals = new Map<string, number>()

  for (const point of series) {
    if (point.value < 0 || point.value > 1000) continue
    const date = point.timestamp.slice(0, 10)
    dailyTotals.set(date, (dailyTotals.get(date) ?? 0) + point.value * 0.5)
  }

  const precipitation_data = Array.from(dailyTotals.entries())
    .map(([date, precipitation_mm]) => ({ date, precipitation_mm }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    precipitation_data,
    monthly_total: precipitation_data.reduce((sum, point) => sum + point.precipitation_mm, 0),
  }
}
