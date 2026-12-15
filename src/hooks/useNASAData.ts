import { useState, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'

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
  const { toast } = useToast()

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
      const edgeCachedTypes = ['MODIS', 'SMAP', 'GPM_IMERG', 'NASA_POWER_SOIL_MOISTURE', 'NASA_POWER_PRECIPITATION']
      let cacheLocationKey = request.location ?? 'global'
      if (type === 'NASA_POWER') {
        const now = new Date()
        const endD = request.endDate ? new Date(request.endDate) : now
        const startD = request.startDate ? new Date(request.startDate) : new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)
        const toYMD = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth()+1).padStart(2,'0')}${String(d.getUTCDate()).padStart(2,'0')}`
        const DEFAULT_PARAMS = ['T2M','RH2M','WS2M','ALLSKY_SFC_SW_DWN']
        const params = (request.parameters && request.parameters.length ? request.parameters : DEFAULT_PARAMS)
        cacheLocationKey = `lat=${request.latitude},lon=${request.longitude},start=${toYMD(startD)},end=${toYMD(endD)},params=${params.join(',')}`
      }

      if (!edgeCachedTypes.includes(type)) {
        try {
          const { data: cached } = await supabase
            .from('nasa_data_cache')
            .select('data, expires_at')
            .eq('data_type', type)
            .eq('location', cacheLocationKey)
            .gte('expires_at', new Date().toISOString())
            .single()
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
      if (!import.meta.env.DEV) {
        toast({
          title: "NASA Data Error",
          description: errorMessage,
          variant: "destructive"
        })
      }
      return null
    } finally {
      setLoading(false)
    }
  }, [toast])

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
