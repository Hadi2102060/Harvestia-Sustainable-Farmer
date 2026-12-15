import { useEffect, useState, type FormEvent } from 'react'
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  isValidFarmCoordinates,
  type CoordinateSource,
  type Coordinates,
} from '@/hooks/useGeolocationCoordinates'

interface FarmLocationPickerProps {
  coords: Coordinates | null
  source: CoordinateSource
  locating: boolean
  onSave: (coords: Coordinates) => void
}

export function FarmLocationPicker({ coords, source, locating, onSave }: FarmLocationPickerProps) {
  const [editing, setEditing] = useState(!coords)
  const [latitude, setLatitude] = useState(coords ? String(coords.lat) : '')
  const [longitude, setLongitude] = useState(coords ? String(coords.lon) : '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (coords) {
      setLatitude(String(coords.lat))
      setLongitude(String(coords.lon))
      setEditing(false)
      setError(null)
    } else {
      setEditing(true)
    }
  }, [coords])

  const saveLocation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = { lat: Number(latitude), lon: Number(longitude) }
    if (!latitude.trim() || !longitude.trim() || !isValidFarmCoordinates(next)) {
      setError('Enter a latitude from -90 to 90 and longitude from -180 to 180.')
      return
    }

    try {
      onSave(next)
      setError(null)
      setEditing(false)
    } catch {
      setError('Could not save this location in your browser. Check browser storage permissions and try again.')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="h-4 w-4 text-primary" />
          Farm location
        </CardTitle>
        {coords && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditing(value => !value)}
          >
            {editing ? 'Cancel' : 'Change location'}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {coords && !editing && (
          <p className="text-sm text-muted-foreground">
            {source === 'manual' ? 'Saved farm coordinates' : 'Device location'} · {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}
          </p>
        )}
        {editing && (
          <>
            <p className="text-sm text-muted-foreground">
              {locating
                ? 'Trying your device location. You can also enter farm coordinates below.'
                : 'Location is required for local NASA data. Enter the farm latitude and longitude; no default location is used.'}
            </p>
            <form onSubmit={saveLocation} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="farm-latitude">Latitude</Label>
                <Input
                  id="farm-latitude"
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  value={latitude}
                  onChange={event => setLatitude(event.target.value)}
                  placeholder="e.g. 23.8103"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="farm-longitude">Longitude</Label>
                <Input
                  id="farm-longitude"
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  value={longitude}
                  onChange={event => setLongitude(event.target.value)}
                  placeholder="e.g. 90.4125"
                />
              </div>
              <Button type="submit">Save location</Button>
            </form>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default FarmLocationPicker
