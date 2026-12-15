import { useCallback, useEffect, useRef, useState } from 'react'

const FARM_COORDINATES_STORAGE_KEY = 'harvestia.farm-coordinates'
const DEFAULT_FARM_COORDINATES: Coordinates = { lat: 23.8103, lon: 90.4125 }

export interface Coordinates {
  lat: number
  lon: number
}

export type CoordinateSource = 'device' | 'manual' | null

interface LocationState {
  coords: Coordinates | null
  source: CoordinateSource
}

export function isValidFarmCoordinates(coords: Coordinates): boolean {
  return Number.isFinite(coords.lat)
    && Number.isFinite(coords.lon)
    && coords.lat >= -90
    && coords.lat <= 90
    && coords.lon >= -180
    && coords.lon <= 180
}

function readSavedCoordinates(): Coordinates | null {
  try {
    const saved = window.localStorage.getItem(FARM_COORDINATES_STORAGE_KEY)
    if (!saved) return null

    const value: unknown = JSON.parse(saved)
    if (
      typeof value === 'object'
      && value !== null
      && 'lat' in value
      && 'lon' in value
      && typeof value.lat === 'number'
      && typeof value.lon === 'number'
      && isValidFarmCoordinates({ lat: value.lat, lon: value.lon })
    ) {
      return { lat: value.lat, lon: value.lon }
    }

    window.localStorage.removeItem(FARM_COORDINATES_STORAGE_KEY)
  } catch (error) {
    console.warn('Could not read the saved farm location', error)
  }
  return null
}

export function useGeolocationCoordinates(enabled = true) {
  const [location, setLocation] = useState<LocationState>(() => {
    const saved = readSavedCoordinates()
    return { coords: saved ?? DEFAULT_FARM_COORDINATES, source: saved ? 'manual' : 'device' }
  })
  const [loading, setLoading] = useState(false)
  const manualOverride = useRef(location.source === 'manual')

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }

    const saved = readSavedCoordinates()
    if (saved) {
      manualOverride.current = true
      setLocation({ coords: saved, source: 'manual' })
      setLoading(false)
      return
    }

    manualOverride.current = false
    let cancelled = false
    setLoading(true)
    if (!navigator.geolocation) {
      setLoading(false)
      return () => { cancelled = true }
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled || manualOverride.current) return
        setLocation({
          coords: { lat: position.coords.latitude, lon: position.coords.longitude },
          source: 'device',
        })
        setLoading(false)
      },
      () => {
        if (!cancelled && !manualOverride.current) {
          setLocation({ coords: DEFAULT_FARM_COORDINATES, source: 'device' })
          setLoading(false)
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    )

    return () => { cancelled = true }
  }, [enabled])

  const setManualCoordinates = useCallback((coords: Coordinates) => {
    if (!isValidFarmCoordinates(coords)) {
      throw new RangeError('Enter a valid latitude and longitude.')
    }
    window.localStorage.setItem(FARM_COORDINATES_STORAGE_KEY, JSON.stringify(coords))
    manualOverride.current = true
    setLocation({ coords, source: 'manual' })
    setLoading(false)
  }, [])

  return { coords: location.coords, source: location.source, loading, setManualCoordinates }
}
