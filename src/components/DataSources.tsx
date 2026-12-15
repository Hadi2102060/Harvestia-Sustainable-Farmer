import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExternalLink } from 'lucide-react'

export const DataSources: React.FC = () => {
  const items = [
    {
      title: 'NASA POWER (Agroclimatology)',
      desc: 'Public daily point data for temperature, humidity, wind, and solar radiation.',
      href: 'https://power.larc.nasa.gov/'
    },
    {
      title: 'SMAP L4 (NSIDC DAAC)',
      desc: 'Live numeric root-zone soil moisture (0–100 cm), 3-hourly at 9 km resolution. The Edge Function retrieves point subsets using NASA Earthdata authentication.',
      href: 'https://nsidc.org/data/spl4smgp/versions/8'
    },
    {
      title: 'GPM IMERG Early (GES DISC)',
      desc: 'Live 30-minute precipitation-rate point data at 0.1° resolution. Daily totals are calculated from each rate × 0.5 hours; Early Run is near-real-time and preliminary.',
      href: 'https://disc.gsfc.nasa.gov/datasets/GPM_3IMERGHHE_07/summary'
    },
    {
      title: 'NASA MODIS MOD13Q1 (ORNL DAAC)',
      desc: 'Live 250 m, 16-day NDVI point subsets from the public ORNL DAAC REST API. Values are scaled using the product metadata and quality-filtered.',
      href: 'https://modis.ornl.gov/data/modis_webservice.html'
    },
    {
      title: 'NASA GIBS WMTS',
      desc: 'Live public map imagery for MODIS Terra NDVI and daytime land-surface temperature, SMAP L4 root-zone soil moisture, and GPM IMERG 30-minute precipitation. Map tiles are visual overlays; they are not the numeric chart values.',
      href: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml'
    }
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Sources</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((it) => (
          <div key={it.title} className="p-3 rounded-md border">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{it.title}</div>
                <div className="text-sm text-muted-foreground">{it.desc}</div>
              </div>
              <a className="ml-3 inline-flex items-center text-primary hover:underline" href={it.href} target="_blank" rel="noreferrer noopener">
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default DataSources
