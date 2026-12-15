export interface NASADataRequest {
  dataType: 'MODIS' | 'VIIRS' | 'SMAP' | 'ECOSTRESS' | 'GPM_IMERG' | 'MERRA2' | 'NASA_POWER' | 'GIBS' | 'GISS' | 'OCO-2' | 'Landsat'
  location?: string
  latitude?: number
  longitude?: number
  startDate?: string
  endDate?: string
  parameters?: string[]
}

const ALLOWED_DATA_TYPES = new Set<NASADataRequest['dataType']>([
  'MODIS', 'VIIRS', 'SMAP', 'ECOSTRESS', 'GPM_IMERG', 'MERRA2',
  'NASA_POWER', 'GIBS', 'GISS', 'OCO-2', 'Landsat',
])
const ALLOWED_POWER_PARAMETERS = new Set([
  'T2M', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN',
])

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function validateNasaDataRequest(value: unknown): NASADataRequest | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const body = value as Record<string, unknown>
  if (typeof body.dataType !== 'string' ||
    !ALLOWED_DATA_TYPES.has(body.dataType as NASADataRequest['dataType'])) {
    return null
  }
  if (body.location !== undefined &&
    (typeof body.location !== 'string' || body.location.length > 128)) {
    return null
  }
  for (const coordinate of ['latitude', 'longitude'] as const) {
    const number = body[coordinate]
    if (number !== undefined &&
      (typeof number !== 'number' || !Number.isFinite(number) ||
        (coordinate === 'latitude' && (number < -90 || number > 90)) ||
        (coordinate === 'longitude' && (number < -180 || number > 180)))) {
      return null
    }
  }
  for (const date of ['startDate', 'endDate'] as const) {
    if (body[date] !== undefined && !isValidDate(body[date])) return null
  }
  const defaultEnd = new Date()
  const defaultStart = new Date(defaultEnd.getTime() - 29 * 24 * 60 * 60 * 1000)
  const effectiveStart = body.startDate
    ? Date.parse(`${body.startDate}T00:00:00Z`)
    : defaultStart.getTime()
  const effectiveEnd = body.endDate
    ? Date.parse(`${body.endDate}T00:00:00Z`)
    : defaultEnd.getTime()
  if (effectiveStart > effectiveEnd ||
    effectiveEnd - effectiveStart > 366 * 24 * 60 * 60 * 1000) {
    return null
  }
  if (body.parameters !== undefined) {
    if (!Array.isArray(body.parameters) ||
      body.parameters.length > ALLOWED_POWER_PARAMETERS.size ||
      !body.parameters.every((parameter) =>
        typeof parameter === 'string' && ALLOWED_POWER_PARAMETERS.has(parameter)
      )) {
      return null
    }
  }
  if (body.dataType === 'NASA_POWER' &&
    (typeof body.latitude !== 'number' || typeof body.longitude !== 'number')) {
    return null
  }

  return {
    dataType: body.dataType as NASADataRequest['dataType'],
    location: typeof body.location === 'string' ? body.location : undefined,
    latitude: typeof body.latitude === 'number' ? body.latitude : undefined,
    longitude: typeof body.longitude === 'number' ? body.longitude : undefined,
    startDate: typeof body.startDate === 'string' ? body.startDate : undefined,
    endDate: typeof body.endDate === 'string' ? body.endDate : undefined,
    parameters: Array.isArray(body.parameters) ? body.parameters as string[] : undefined,
  }
}
