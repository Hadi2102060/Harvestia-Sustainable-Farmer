// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'
import { enforceRateLimit } from '../_shared/rate-limit.ts'
import { validateNasaDataRequest, type NASADataRequest } from './validation.ts'
import {
  normalizeModisNDVI,
  normalizeGpmHalfHourlyPrecipitation,
  normalizePowerPrecipitation,
  normalizePowerRootZoneWetness,
  normalizeSmapRootZone,
  type PowerDailyRow,
} from './normalizers.ts'
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

interface NASAPowerArgs {
  latitude: number
  longitude: number
  startDate?: string
  endDate?: string
  parameters?: string[]
}

const MAX_REQUEST_BYTES = 16 * 1024
const LIVE_CACHE_SOURCES: Partial<Record<NASADataRequest['dataType'], string>> = {
  NASA_POWER: 'NASA POWER API',
  NASA_POWER_SOIL_MOISTURE: 'NASA POWER API',
  NASA_POWER_PRECIPITATION: 'NASA POWER API',
  MODIS: 'NASA MODIS / ORNL DAAC',
  SMAP: 'NASA SMAP L4 / NSIDC DAAC',
  GPM_IMERG: 'NASA GPM IMERG Early / GES DISC',
}

function toYMD(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

async function fetchNASAPower({ latitude, longitude, startDate, endDate, parameters }: NASAPowerArgs) {
  const DEFAULT_PARAMS = ['T2M', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN']
  const params = (parameters && parameters.length ? parameters : DEFAULT_PARAMS).join(',')

  const now = new Date()
  const end = endDate ? new Date(endDate) : now
  const start = startDate ? new Date(startDate) : new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)

  const startYMD = toYMD(start)
  const endYMD = toYMD(end)

  const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=${encodeURIComponent(params)}&community=AG&longitude=${longitude}&latitude=${latitude}&start=${startYMD}&end=${endYMD}&format=JSON`

  const resp = await fetch(url, { headers: { 'Accept': 'application/json' } })
  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`NASA POWER request failed (${resp.status}): ${text}`)
  }
  const json = await resp.json() as {
    properties?: { parameter?: Record<string, Record<string, number>> }
    parameters?: Record<string, Record<string, number>>
  }
  const paramRoot: Record<string, Record<string, number>> = (json.properties?.parameter) || (json.parameters ?? {})

  // Collect all date keys from the first parameter available
  const sampleParamKey = Object.keys(paramRoot)[0]
  const dateKeys = sampleParamKey ? Object.keys(paramRoot[sampleParamKey]) : []

  const daily_data = dateKeys.map((k: string) => {
    const dateISO = `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`
    const entry: Record<string, number | null | string> = { date: dateISO }
    for (const p of (parameters && parameters.length ? parameters : DEFAULT_PARAMS)) {
      entry[p] = (paramRoot[p] && typeof paramRoot[p][k] !== 'undefined') ? paramRoot[p][k] : null
    }
    return entry
  })

  return {
    type: 'NASA_POWER_Agro',
    source: 'NASA POWER API',
    latitude,
    longitude,
    timestamp: new Date().toISOString(),
    parameters: (parameters && parameters.length ? parameters : DEFAULT_PARAMS),
    data: { daily_data }
  }
}

function toModisDate(date: Date): string {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86400000)
  return `A${date.getUTCFullYear()}${String(dayOfYear).padStart(3, '0')}`
}

async function fetchModisNDVI({ latitude, longitude, startDate, endDate }: NASAPowerArgs) {
  const end = endDate ? new Date(`${endDate}T00:00:00Z`) : new Date()
  const start = startDate
    ? new Date(`${startDate}T00:00:00Z`)
    : new Date(end.getTime() - 159 * 86400000)
  const url = new URL('https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset')
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('startDate', toModisDate(start))
  url.searchParams.set('endDate', toModisDate(end))
  url.searchParams.set('kmAboveBelow', '0')
  url.searchParams.set('kmLeftRight', '0')

  const response = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`NASA MODIS subset request failed (${response.status}): ${text}`)
  }

  const result = await response.json() as {
    subset?: Array<{ calendar_date?: string; band?: string; data?: number[] }>
  }
  const { ndvi_values, average_ndvi } = normalizeModisNDVI(result.subset ?? [])

  return {
    type: 'MODIS_NDVI',
    source: 'NASA MODIS / ORNL DAAC',
    dataset: 'MOD13Q1.061 250 m 16-day NDVI',
    latitude,
    longitude,
    timestamp: new Date().toISOString(),
    data: { ndvi_values, average_ndvi },
  }
}

async function fetchEarthdataPointSeries(
  args: NASAPowerArgs,
  token: string,
  collectionId: string,
  variable: string,
) {
  const end = args.endDate ?? new Date().toISOString().slice(0, 10)
  const start = args.startDate ?? new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10)
  const url = new URL(
    `/ogc-api-EDR/1.1.0/collections/${collectionId}/position`,
    'https://harmony.earthdata.nasa.gov',
  )
  url.searchParams.set('coords', `POINT(${args.longitude} ${args.latitude})`)
  url.searchParams.set('datetime', `${start}T00:00:00Z/${end}T23:59:59Z`)
  url.searchParams.set('parameter-name', variable)
  url.searchParams.set('f', 'application/prs.coverage+json')
  url.searchParams.set('maxResults', '2000')
  url.searchParams.set('forceAsync', 'false')

  const response = await fetch(url, {
    headers: {
      Accept: 'application/prs.coverage+json, application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  if (!response.ok) {
    const text = (await response.text()).slice(0, 500)
    throw new Error(`NASA Harmony point request failed (${response.status}): ${text}`)
  }

  return await response.json() as Parameters<typeof normalizeSmapRootZone>[0]
}

async function fetchSmapRootZone(args: NASAPowerArgs, token: string) {
  const coverage = await fetchEarthdataPointSeries(
    args,
    token,
    'C3480440870-NSIDC_CPRD',
    'Geophysical_Data/sm_rootzone',
  )
  const data = normalizeSmapRootZone(coverage)
  if (!data.soil_moisture_levels.length) throw new Error('NASA SMAP returned no valid root-zone observations for this location and period')

  return {
    type: 'SMAP_L4_ROOT_ZONE_SOIL_MOISTURE',
    source: 'NASA SMAP L4 / NSIDC DAAC',
    dataset: 'SPL4SMGP v008 (3-hourly, 9 km; root zone 0–100 cm)',
    latitude: args.latitude,
    longitude: args.longitude,
    timestamp: new Date().toISOString(),
    data,
  }
}

async function fetchGpmPrecipitation(args: NASAPowerArgs, token: string) {
  const coverage = await fetchEarthdataPointSeries(
    args,
    token,
    'C2723758340-GES_DISC',
    'Grid/precipitation',
  )
  const data = normalizeGpmHalfHourlyPrecipitation(coverage)
  if (!data.precipitation_data.length) throw new Error('NASA GPM returned no valid precipitation observations for this location and period')

  return {
    type: 'GPM_IMERG_EARLY_PRECIPITATION',
    source: 'NASA GPM IMERG Early / GES DISC',
    dataset: 'GPM_3IMERGHHE v07 (30-minute, 0.1° precipitation rate)',
    sourceNote: 'Daily totals are calculated from the half-hourly rate (mm/hr × 0.5 hr).',
    latitude: args.latitude,
    longitude: args.longitude,
    timestamp: new Date().toISOString(),
    data,
  }
}

async function fetchPowerRootZoneWetness(args: NASAPowerArgs) {
  const power = await fetchNASAPower({ ...args, parameters: ['GWETROOT'] })
  const rows = (power.data as { daily_data: PowerDailyRow[] }).daily_data
  const { soil_moisture_levels, average_moisture } = normalizePowerRootZoneWetness(rows)

  return {
    type: 'NASA_POWER_ROOT_ZONE_WETNESS',
    source: 'NASA POWER API',
    dataset: 'GWETROOT (root-zone soil wetness)',
    sourceNote: 'NASA POWER root-zone wetness; this is not a SMAP retrieval.',
    latitude: args.latitude,
    longitude: args.longitude,
    timestamp: new Date().toISOString(),
    data: { soil_moisture_levels, average_moisture },
  }
}

async function fetchPowerPrecipitation(args: NASAPowerArgs) {
  const power = await fetchNASAPower({ ...args, parameters: ['PRECTOTCORR'] })
  const rows = (power.data as { daily_data: PowerDailyRow[] }).daily_data
  const { precipitation_data, monthly_total } = normalizePowerPrecipitation(rows)

  return {
    type: 'NASA_POWER_PRECIPITATION',
    source: 'NASA POWER API',
    dataset: 'PRECTOTCORR (corrected precipitation, mm/day)',
    sourceNote: 'NASA POWER precipitation; this is not a GPM IMERG retrieval.',
    latitude: args.latitude,
    longitude: args.longitude,
    timestamp: new Date().toISOString(),
    data: {
      precipitation_data,
      monthly_total,
    },
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    if (req.method === 'GET') {
      return new Response(
        JSON.stringify({ ok: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const contentLength = Number(req.headers.get('content-length') ?? 0)
    if (contentLength > MAX_REQUEST_BYTES) {
      return new Response(JSON.stringify({ error: 'Request must be JSON and smaller than 16 KB' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    if (!req.headers.get('content-type')?.includes('application/json')) {
      return new Response(JSON.stringify({ error: 'Content-Type must be application/json' }), {
        status: 415,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const requestText = await req.text()
    if (new TextEncoder().encode(requestText).byteLength > MAX_REQUEST_BYTES) {
      return new Response(JSON.stringify({ error: 'Request must be smaller than 16 KB' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'NASA data service is not configured' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey)

    let rateLimited: boolean
    try {
      rateLimited = await enforceRateLimit(req, 'nasa-data', 60, 10)
    } catch (rateError) {
      console.error('NASA rate-limit check failed', rateError)
      return new Response(JSON.stringify({ error: 'NASA data service is temporarily unavailable' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    if (rateLimited) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please retry later.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let requestBody: unknown
    try {
      requestBody = JSON.parse(requestText)
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const validatedRequest = validateNasaDataRequest(requestBody)
    if (!validatedRequest) {
      return new Response(JSON.stringify({ error: 'Invalid NASA data request' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const {
      dataType,
      location = 'global',
      latitude,
      longitude,
      startDate,
      endDate,
      parameters,
    } = validatedRequest

    let cacheLocationKey = location
    if (dataType === 'NASA_POWER') {
      const now = new Date()
      const endD = endDate ? new Date(endDate) : now
      const startD = startDate ? new Date(startDate) : new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)
      const DEFAULT_PARAMS = ['T2M', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN']
      const paramList = (parameters && parameters.length ? parameters : DEFAULT_PARAMS)
      const normalizedLat = typeof latitude === 'number' ? Number(latitude.toFixed(3)) : latitude
      const normalizedLon = typeof longitude === 'number' ? Number(longitude.toFixed(3)) : longitude
      cacheLocationKey = `lat=${normalizedLat},lon=${normalizedLon},start=${toYMD(startD)},end=${toYMD(endD)},params=${paramList.join(',')}`
    } else if (dataType === 'MODIS' || dataType === 'SMAP' || dataType === 'GPM_IMERG' || dataType === 'NASA_POWER_SOIL_MOISTURE' || dataType === 'NASA_POWER_PRECIPITATION') {
      cacheLocationKey = `lat=${latitude},lon=${longitude},start=${startDate ?? 'latest'},end=${endDate ?? 'latest'}`
    } else if (dataType === 'ECOSTRESS' || dataType === 'MERRA2') {
      // Normalize to location string when available, otherwise lat/lon
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        cacheLocationKey = `lat=${latitude},lon=${longitude}`
      }
    }

    // Check cache first
    const { data: cachedData, error: cacheReadError } = await supabase
      .from('nasa_data_cache')
      .select('data')
      .eq('data_type', dataType)
      .eq('location', cacheLocationKey)
      .gte('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (cacheReadError) throw new Error(`NASA cache read failed: ${cacheReadError.message}`)

    const cachedValue = cachedData?.data as { source?: string } | null
    const requiredSource = LIVE_CACHE_SOURCES[dataType]
    if (cachedData && (!requiredSource || cachedValue?.source === requiredSource)) {
      console.log(`Returning cached NASA ${dataType} data for ${location}`)
      return new Response(JSON.stringify(cachedData.data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Data generation/fetch
    let nasaData: Record<string, unknown>
    const pointDataTypes = [
      'NASA_POWER',
      'MODIS',
      'SMAP',
      'GPM_IMERG',
      'NASA_POWER_SOIL_MOISTURE',
      'NASA_POWER_PRECIPITATION',
    ]
    if (pointDataTypes.includes(dataType)) {
      if (typeof latitude !== 'number' || typeof longitude !== 'number') {
        return new Response(JSON.stringify({ error: 'Latitude and longitude are required for this NASA dataset' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const pointArgs: NASAPowerArgs = { latitude, longitude, startDate, endDate, parameters }
      if (dataType === 'NASA_POWER') {
        nasaData = await fetchNASAPower(pointArgs)
      } else if (dataType === 'MODIS') {
        nasaData = await fetchModisNDVI(pointArgs)
      } else if (dataType === 'NASA_POWER_SOIL_MOISTURE') {
        nasaData = await fetchPowerRootZoneWetness(pointArgs)
      } else if (dataType === 'NASA_POWER_PRECIPITATION') {
        nasaData = await fetchPowerPrecipitation(pointArgs)
      } else if (dataType === 'SMAP' || dataType === 'GPM_IMERG') {
        const earthdataToken = Deno.env.get('NASA_EARTHDATA_TOKEN')
        if (!earthdataToken) {
          return new Response(JSON.stringify({ error: 'NASA Earthdata access is not configured' }), {
            status: 503,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
        nasaData = dataType === 'SMAP'
          ? await fetchSmapRootZone(pointArgs, earthdataToken)
          : await fetchGpmPrecipitation(pointArgs, earthdataToken)
      } else {
        return new Response(JSON.stringify({ error: 'Unsupported live NASA data type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    } else {
      nasaData = {
        ...generateNASAData(dataType, location, startDate, endDate, latitude, longitude, parameters),
        source: 'synthetic-demo',
      }
    }

    const cachedAt = new Date()
    const expiresAt = new Date(cachedAt.getTime() + 6 * 60 * 60 * 1000)
    const { data: existingCache, error: existingCacheError } = await supabase
      .from('nasa_data_cache')
      .select('id')
      .eq('data_type', dataType)
      .eq('location', cacheLocationKey)
      .order('cached_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (existingCacheError) throw new Error(`NASA cache lookup failed: ${existingCacheError.message}`)

    const cacheRow = {
      data_type: dataType,
      location: cacheLocationKey,
      data: nasaData,
      cached_at: cachedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    }
    const cacheWrite = existingCache
      ? await supabase.from('nasa_data_cache').update(cacheRow).eq('id', existingCache.id)
      : await supabase.from('nasa_data_cache').insert(cacheRow)
    if (cacheWrite.error) throw new Error(`NASA cache write failed: ${cacheWrite.error.message}`)

    console.log(`Generated and cached NASA ${dataType} data for ${location}`)

    return new Response(JSON.stringify(nasaData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('NASA Data API Error:', message)
    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

function generateNASAData(dataType: string, location: string, startDate?: string, endDate?: string, latitude?: number, longitude?: number, parameters?: string[]) {
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  
  switch (dataType) {
    case 'GISS':
      // Climate and temperature data
      return {
        type: 'GISS_Temperature',
        location: location,
        timestamp: now.toISOString(),
        data: {
          temperature_data: Array.from({ length: 30 }, (_, i) => ({
            date: new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            temp_celsius: 15 + Math.random() * 20,
            humidity: 40 + Math.random() * 40,
            precipitation_mm: Math.random() * 10
          })),
          climate_trend: Math.random() > 0.5 ? 'Warming' : 'Stable',
          growing_season_outlook: Math.random() > 0.3 ? 'Favorable' : 'Challenging',
          frost_risk: Math.random() > 0.8 ? 'High' : 'Low'
        }
      }
      
    case 'OCO-2':
      // Carbon dioxide monitoring
      return {
        type: 'OCO2_Carbon',
        location: location,
        timestamp: now.toISOString(),
        data: {
          co2_levels: Array.from({ length: 30 }, (_, i) => ({
            date: new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            co2_ppm: 410 + Math.random() * 20,
            carbon_flux: -2 + Math.random() * 4 // Negative = absorption
          })),
          carbon_sequestration_rate: 2.5 + Math.random() * 2,
          sustainability_score: 65 + Math.random() * 30,
          recommendation: 'Consider cover crops to increase carbon absorption'
        }
      }
      
    case 'Landsat':
      // Land use and change detection
      return {
        type: 'Landsat_Land_Use',
        location: location,
        timestamp: now.toISOString(),
        data: {
          land_classification: {
            cropland: 65 + Math.random() * 20,
            forest: 10 + Math.random() * 15,
            grassland: 15 + Math.random() * 10,
            urban: 5 + Math.random() * 5,
            water: 2 + Math.random() * 3
          },
          change_detection: {
            crop_expansion: Math.random() * 5,
            deforestation_rate: Math.random() * 2,
            urbanization_rate: Math.random() * 3
          },
          land_health_index: 70 + Math.random() * 25
        }
      }

    case 'VIIRS':
      // VIIRS Enhanced Vegetation Index
      return {
        type: 'VIIRS_EVI',
        location: location,
        timestamp: now.toISOString(),
        data: {
          evi_values: Array.from({ length: 30 }, (_, i) => ({
            date: new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            evi: 0.2 + Math.random() * 0.6,
            quality_flag: Math.random() > 0.1 ? 'Good' : 'Marginal'
          })),
          vegetation_phenology: Math.random() > 0.5 ? 'Growing' : 'Senescent',
          biomass_estimate: 150 + Math.random() * 100
        }
      }

    case 'ECOSTRESS':
      // Evapotranspiration and water stress
      return {
        type: 'ECOSTRESS_ET',
        location: location,
        latitude: latitude || 0,
        longitude: longitude || 0,
        timestamp: now.toISOString(),
        data: {
          evapotranspiration: Array.from({ length: 15 }, (_, i) => ({
            date: new Date(thirtyDaysAgo.getTime() + i * 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            et_mm_day: 3 + Math.random() * 8,
            water_stress_index: Math.random(),
            canopy_temperature: 25 + Math.random() * 15
          })),
          water_use_efficiency: 1.5 + Math.random() * 2,
          stress_level: Math.random() > 0.7 ? 'High' : Math.random() > 0.4 ? 'Moderate' : 'Low'
        }
      }

    case 'MERRA2':
      // Modern-Era Retrospective Analysis
      return {
        type: 'MERRA2_Meteorology',
        location: location,
        latitude: latitude || 0,
        longitude: longitude || 0,
        timestamp: now.toISOString(),
        data: {
          meteorological_data: Array.from({ length: 30 }, (_, i) => ({
            date: new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            temperature_2m: 15 + Math.random() * 20,
            relative_humidity: 40 + Math.random() * 40,
            wind_speed: Math.random() * 10,
            solar_radiation: 15 + Math.random() * 25,
            reference_et0: 2 + Math.random() * 6
          })),
          climate_summary: {
            avg_temperature: 25 + Math.random() * 10,
            total_solar: 600 + Math.random() * 200,
            vapor_pressure_deficit: 0.5 + Math.random() * 2
          }
        }
      }

    case 'NASA_POWER': {
      // Handled by fetchNASAPower for real data; fallback synthetic retained above
      const requestedParams = parameters || ['T2M', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN']
      return {
        type: 'NASA_POWER_Agro',
        location,
        latitude: latitude || 0,
        longitude: longitude || 0,
        timestamp: now.toISOString(),
        parameters: requestedParams,
        data: { daily_data: [] }
      }
    }

    case 'GIBS':
      // Global Imagery Browse Services
      return {
        type: 'GIBS_Imagery',
        location: location,
        timestamp: now.toISOString(),
        data: {
          available_layers: [
            'MODIS_Terra_NDVI_8Day',
            'SMAP_L4_Analyzed_Root_Zone_Soil_Moisture',
            'IMERG_Precipitation_Rate_30min',
            'MODIS_Terra_Land_Surface_Temp_Day'
          ],
          tile_services: {
            wmts_endpoint: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/',
            projection: 'EPSG:3857',
            tile_format: 'PNG'
          },
          temporal_coverage: {
            start_date: '2000-01-01',
            end_date: now.toISOString().split('T')[0]
          }
        }
      }
      
    default:
      return {
        type: 'Unknown',
        error: 'Unsupported data type'
      }
  }
}
