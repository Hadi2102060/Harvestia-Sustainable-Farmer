import { useCallback, useEffect, useRef, useState } from 'react'

const FARM_COORDINATES_STORAGE_KEY = 'harvestia.farm-coordinates'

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
    return { coords: saved, source: saved ? 'manual' : null }
  })
  const [loading, setLoading] = useState(!location.coords)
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

    const requestDeviceLocation = () => navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled || manualOverride.current) return
        setLocation({
          coords: { lat: position.coords.latitude, lon: position.coords.longitude },
          source: 'device',
        })
        setLoading(false)
      },
      () => {
        if (!cancelled && !manualOverride.current) setLoading(false)
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    )

    if ('permissions' in navigator && navigator.permissions?.query) {
      void navigator.permissions.query({ name: 'geolocation' }).then((permission) => {
        if (cancelled) return
        if (permission.state === 'granted' || permission.state === 'prompt') {
          setLoading(true)
          requestDeviceLocation()
        } else {
          setLoading(false)
        }
      }).catch(() => requestDeviceLocation())
    } else {
      requestDeviceLocation()
    }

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
