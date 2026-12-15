import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Coordinates } from '@/hooks/useGeolocationCoordinates'
import { Droplets, Loader2, MapPin } from 'lucide-react'

type MoisturePoint = { date: string; moisture_percent?: number | null }

interface SoilMoistureNowProps {
  coords: Coordinates | null
  last: MoisturePoint | null
  loading: boolean
  source: 'smap' | 'power' | null
}

export const SoilMoistureNow: React.FC<SoilMoistureNowProps> = ({ coords, last, loading, source }) => {

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {source === 'power' ? 'Root-zone Soil Wetness (NASA POWER)' : 'Root-zone Soil Moisture (NASA SMAP L4)'}
          {coords && (
            <Badge variant="outline" className="ml-1 text-xs flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}
            </Badge>
          )}
          {loading && <Badge variant="secondary" className="ml-2"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Loading</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!last ? (
          <div className="text-sm text-muted-foreground">
            {loading
              ? 'Loading NASA SMAP observations…'
              : coords
                ? 'No NASA SMAP reading is available right now.'
                : 'Set your farm location to load NASA SMAP data.'}
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3 rounded-md border w-fit">
            <Droplets className="h-5 w-5 text-blue-500" />
            <div>
              <div className="text-xs text-muted-foreground">{source === 'power' ? 'NASA POWER GWETROOT modelled root-zone wetness' : 'SMAP L4 root-zone moisture (0–100 cm)'}</div>
              <div className="font-semibold">{last.moisture_percent?.toFixed?.(1) ?? last.moisture_percent ?? '—'}%</div>
              <div className="text-xs text-muted-foreground">Latest observation · {last.date}</div>
              {source === 'power' && <div className="mt-1 max-w-sm text-xs text-muted-foreground">SMAP is unavailable. Showing NASA POWER GWETROOT modelled soil wetness, not a SMAP measurement.</div>}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SoilMoistureNow
