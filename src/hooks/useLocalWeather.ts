import React from 'react'
import { useNASAData } from '@/hooks/useNASAData'
import { useGeolocationCoordinates, type Coordinates } from '@/hooks/useGeolocationCoordinates'

export type LocalWeatherDay = {
  date: string
  T2M?: number | null
  RH2M?: number | null
  WS2M?: number | null
  ALLSKY_SFC_SW_DWN?: number | null
}

export function getLatestAvailableWeatherDay(days: LocalWeatherDay[]): LocalWeatherDay | null {
  return days.slice().reverse().find(day => (
    [day.T2M, day.RH2M, day.WS2M, day.ALLSKY_SFC_SW_DWN]
      .some(value => typeof value === 'number')
  )) ?? null
}

export function useLocalWeather(coordsOverride?: Coordinates | null, waitForCoordinates = false) {
  const { fetchNASAPowerData, loading, error } = useNASAData()
  const hasCoordinateOverride = coordsOverride !== undefined
  const { coords: detectedCoords } = useGeolocationCoordinates(!hasCoordinateOverride)
  const coords = hasCoordinateOverride ? coordsOverride : detectedCoords
  const [last, setLast] = React.useState<LocalWeatherDay | null>(null)
  const [series, setSeries] = React.useState<LocalWeatherDay[]>([])
  const [refreshVersion, setRefreshVersion] = React.useState(0)
  const refresh = React.useCallback(() => setRefreshVersion((version) => version + 1), [])

  // Helper to sanitize NASA POWER fill values (-999, -9999)
  const sanitize = (v: number | null | undefined) => {
    if (v == null) return null
    if (v <= -900) return null
    return v
  }

  React.useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!coords || waitForCoordinates) {
        setLast(null)
        setSeries([])
        return
      }
      setLast(null)
      setSeries([])
      const data = await fetchNASAPowerData(coords.lat, coords.lon, ['T2M','RH2M','WS2M','ALLSKY_SFC_SW_DWN'])
      if (cancelled) return
      const arr = data?.data?.daily_data as LocalWeatherDay[] | undefined
      if (arr && arr.length > 0) {
        // sanitize entire series
        const sanitized = arr.map(d => ({
          date: d.date,
          T2M: sanitize(d.T2M),
          RH2M: sanitize(d.RH2M),
          WS2M: sanitize(d.WS2M),
          ALLSKY_SFC_SW_DWN: sanitize(d.ALLSKY_SFC_SW_DWN),
        }))
        setSeries(sanitized)
        setLast(getLatestAvailableWeatherDay(sanitized))
      } else {
        setSeries([])
        setLast(null)
      }
    }
    run()
    return () => { cancelled = true }
  }, [coords, fetchNASAPowerData, refreshVersion, waitForCoordinates])

  return { coords, last, series, loading, error, refresh }
}
