import { useState, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'

type NASADataType = 'MODIS' | 'SMAP' | 'GPM_IMERG' | 'VIIRS' | 'ECOSTRESS' | 'MERRA2' | 'NASA_POWER' | 'NASA_POWER_SOIL_MOISTURE' | 'NASA_POWER_PRECIPITATION' | 'GIBS' | 'GISS' | 'OCO-2' | 'Landsat'

interface NASADataRequest {
  dataType: NASADataType
  location?: string
  latitude?: number
  longitude?: number
  startDate?: string
  endDate?: string
  parameters?: string[]
}

export const useNASAData = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchNASAData = useCallback(async (request: NASADataRequest) => {
    setLoading(true)
    setError(null)

    try {
      // Keep NASA requests on the Edge Function path so cache and server credentials apply.
      const hasSupabaseUrl = Boolean(import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_PROJECT_ID)
      const hasSupabaseKey = Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
      const noEnv = !hasSupabaseUrl || !hasSupabaseKey
      if (noEnv) {
        throw new Error('Supabase configuration is missing. Add the project URL and anon key to load NASA data through the Edge Function.')
      }

      // Cache-first (DB) strategy to avoid unnecessary edge function invocations
      // Build cache key same as edge function
      const type = request.dataType
      const edgeCachedTypes = ['MODIS', 'SMAP', 'GPM_IMERG', 'NASA_POWER', 'NASA_POWER_SOIL_MOISTURE', 'NASA_POWER_PRECIPITATION']
      let cacheLocationKey = request.location ?? 'global'
      if (type === 'NASA_POWER') {
        const now = new Date()
        const end = request.endDate ? new Date(`${request.endDate}T00:00:00Z`) : now
        const start = request.startDate ? new Date(`${request.startDate}T00:00:00Z`) : new Date(now.getTime() - 29 * 86400000)
        const toYMD = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
        const params = request.parameters?.length ? request.parameters : ['T2M', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN']
        const lat = typeof request.latitude === 'number' ? Number(request.latitude.toFixed(3)) : request.latitude
        const lon = typeof request.longitude === 'number' ? Number(request.longitude.toFixed(3)) : request.longitude
        cacheLocationKey = `lat=${lat},lon=${lon},start=${toYMD(start)},end=${toYMD(end)},params=${params.join(',')}`
      }
      if (!edgeCachedTypes.includes(type)) {
        try {
          const { data: cached } = await supabase
            .from('nasa_data_cache')
            .select('data, expires_at')
            .eq('data_type', type)
            .eq('location', cacheLocationKey)
            .gte('expires_at', new Date().toISOString())
            .order('expires_at', { ascending: false })
            .limit(1)
            .maybeSingle()
          if (cached?.data) {
            return cached.data as unknown
          }
        } catch {
          // Ignore cache read failures and let the Edge Function handle the request.
        }
      }

      const { data, error } = await supabase.functions.invoke('nasa-data', {
        body: request
      })

      if (error) {
        throw error
      }

      return data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch NASA data'
      setError(errorMessage)
      console.error(`NASA ${request.dataType} request failed`, errorMessage)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchMODISData = useCallback((latitude?: number, longitude?: number, location?: string) =>
    fetchNASAData({ dataType: 'MODIS', latitude, longitude, location }), [fetchNASAData])
  
  const fetchSoilMoistureData = useCallback((latitude?: number, longitude?: number, location?: string) =>
    fetchNASAData({ dataType: 'SMAP', latitude, longitude, location }), [fetchNASAData])
  
  const fetchGISSData = useCallback((location?: string) => 
    fetchNASAData({ dataType: 'GISS', location }), [fetchNASAData])
  
  const fetchOCO2Data = useCallback((location?: string) => 
    fetchNASAData({ dataType: 'OCO-2', location }), [fetchNASAData])
  
  const fetchLandsatData = useCallback((location?: string) => 
    fetchNASAData({ dataType: 'Landsat', location }), [fetchNASAData])

  const fetchVIIRSData = useCallback((location?: string) => 
    fetchNASAData({ dataType: 'VIIRS', location }), [fetchNASAData])
  
  const fetchECOSTRESSData = useCallback((latitude?: number, longitude?: number) => 
    fetchNASAData({ dataType: 'ECOSTRESS', latitude, longitude }), [fetchNASAData])
  
  const fetchPrecipitationData = useCallback((latitude?: number, longitude?: number, location?: string) =>
    fetchNASAData({ dataType: 'GPM_IMERG', latitude, longitude, location }), [fetchNASAData])
  
  const fetchMERRA2Data = useCallback((latitude?: number, longitude?: number) => 
    fetchNASAData({ dataType: 'MERRA2', latitude, longitude }), [fetchNASAData])
  
  const fetchNASAPowerData = useCallback((latitude?: number, longitude?: number, parameters?: string[]) => 
    fetchNASAData({ dataType: 'NASA_POWER', latitude, longitude, parameters }), [fetchNASAData])
  
  const fetchGIBSData = useCallback((location?: string) => 
    fetchNASAData({ dataType: 'GIBS', location }), [fetchNASAData])

  return {
    loading,
    error,
    fetchNASAData,
    fetchMODISData,
    fetchSoilMoistureData,
    fetchGISSData,
    fetchOCO2Data,
    fetchLandsatData,
    fetchVIIRSData,
    fetchECOSTRESSData,
    fetchPrecipitationData,
    fetchMERRA2Data,
    fetchNASAPowerData,
    fetchGIBSData
  }
}
