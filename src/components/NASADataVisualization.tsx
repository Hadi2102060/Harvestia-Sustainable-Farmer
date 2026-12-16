import React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useNASAData } from "@/hooks/useNASAData"
import { useGeolocationCoordinates } from "@/hooks/useGeolocationCoordinates"
import { useAuth } from "@/hooks/useAuth"
import { supabase } from "@/integrations/supabase/client"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Leaf, Droplets, CloudRain, ThermometerSun, Satellite, BarChart3, TrendingUp, TrendingDown, Minus } from "lucide-react"

export type DataType = "MODIS" | "SMAP" | "GPM_IMERG" | "GISS" | "OCO-2" | "Landsat"

interface Props {
  dataType: DataType
  location?: string
  title: string
  description: string
}

// Narrow data shapes per source for safe rendering
interface ModisData {
  ndvi_values: Array<{ date: string; ndvi: number }>
  average_ndvi: number | null
}
interface SoilWetnessData {
  soil_moisture_levels: Array<{ date: string; moisture_percent: number }>
  average_moisture: number | null
}
interface GpmPrecipitationData {
  precipitation_data: Array<{ date: string; precipitation_mm: number }>
  monthly_total: number
}
interface GissData {
  temperature_data: Array<{ date: string; temp_celsius: number }>
  climate_trend: "Warming" | "Cooling" | "Stable" | string
  frost_risk: "High" | "Low" | "Normal" | string
}
interface Oco2Data {
  co2_levels: Array<{ date: string; co2_ppm: number }>
  carbon_sequestration_rate: number
  sustainability_score: number
}
interface LandsatData {
  land_classification: Record<string, number>
  land_health_index: number
}

type NasaBase = {
  timestamp?: string
  source?: string
  sourceNote?: string
  dataset?: string
  data?: unknown
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"] as const

const dataTypeConfig = {
  MODIS: { icon: Leaf, color: "text-green-600", bgColor: "bg-green-100" },
  SMAP: { icon: Droplets, color: "text-blue-600", bgColor: "bg-blue-100" },
  GPM_IMERG: { icon: CloudRain, color: "text-cyan-600", bgColor: "bg-cyan-100" },
  GISS: { icon: ThermometerSun, color: "text-orange-600", bgColor: "bg-orange-100" },
  "OCO-2": { icon: Satellite, color: "text-purple-600", bgColor: "bg-purple-100" },
  Landsat: { icon: BarChart3, color: "text-indigo-600", bgColor: "bg-indigo-100" },
} as const

type ConfigKey = keyof typeof dataTypeConfig

export default function NASADataVisualization({ dataType, location = "global", title, description }: Props) {
  const [nasaData, setNasaData] = React.useState<NasaBase | null>(null)
  const { fetchNASAData, loading, error } = useNASAData()
  const { user, isGuest } = useAuth()
  const userId = user?.id
  const needsCoordinates = dataType === "MODIS" || dataType === "SMAP" || dataType === "GPM_IMERG"
  const { coords, loading: locating } = useGeolocationCoordinates(needsCoordinates)
  const config = dataTypeConfig[dataType as ConfigKey]
  const IconComponent = config.icon

  React.useEffect(() => {
    if (!userId || isGuest) return
    void supabase.rpc('record_nasa_data_view', {}).then(({ error: recordError }) => {
      if (recordError) console.warn('Could not record NASA data activity:', recordError)
    }).catch((recordError: unknown) => {
      console.warn('Could not record NASA data activity:', recordError)
    })
  }, [userId, isGuest])

  React.useEffect(() => {
    let mounted = true
    const load = async () => {
      setNasaData(null)
      if (needsCoordinates && (locating || !coords)) return
      const d = await fetchNASAData({
        dataType,
        location,
        latitude: coords?.lat,
        longitude: coords?.lon,
      })
      if (mounted) setNasaData(d as NasaBase)
    }
    load()
    return () => {
      mounted = false
    }
  }, [dataType, location, fetchNASAData, needsCoordinates, coords, locating])

  const renderChart = () => {
    if (!nasaData?.data) return null
    switch (dataType) {
      case "MODIS": {
        const d = nasaData.data as ModisData
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={d.ndvi_values}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="ndvi" stroke="#16a34a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {typeof d.average_ndvi === "number" ? d.average_ndvi.toFixed(3) : "—"}
                </div>
                <div className="text-sm text-muted-foreground">Average NDVI</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{d.ndvi_values.length}</div>
                <div className="text-sm text-muted-foreground">Valid 16-day composites</div>
              </div>
            </div>
          </div>
        )
      }
      case "SMAP": {
        const d = nasaData.data as SoilWetnessData
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={d.soil_moisture_levels}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis unit="%" />
                <Tooltip />
                <Bar dataKey="moisture_percent" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {typeof d.average_moisture === "number" ? d.average_moisture.toFixed(1) : "—"}%
                </div>
                <div className="text-sm text-muted-foreground">Mean across returned observations</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {d.soil_moisture_levels.length
                    ? `${d.soil_moisture_levels[d.soil_moisture_levels.length - 1].moisture_percent.toFixed(1)}%`
                    : "—"}
                </div>
                <div className="text-sm text-muted-foreground">
                  Latest of {d.soil_moisture_levels.length} readings
                  {d.soil_moisture_levels.length ? ` · ${d.soil_moisture_levels[d.soil_moisture_levels.length - 1].date}` : ""}
                </div>
              </div>
            </div>
          </div>
        )
      }
      case "GPM_IMERG": {
        const d = nasaData.data as GpmPrecipitationData
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={d.precipitation_data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis unit=" mm" />
                <Tooltip />
                <Bar dataKey="precipitation_mm" fill="#0891b2" />
              </BarChart>
            </ResponsiveContainer>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-600">
                {typeof d.monthly_total === "number" ? d.monthly_total.toFixed(1) : "—"} mm
              </div>
              <div className="text-sm text-muted-foreground">Rainfall in returned period (from 30-minute GPM rates)</div>
            </div>
          </div>
        )
      }
      case "GISS": {
        const d = nasaData.data as GissData
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={d.temperature_data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="temp_celsius" stroke="#ea580c" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center space-x-1">
                  {d.climate_trend === "Warming" ? (
                    <TrendingUp className="h-4 w-4 text-red-500" />
                  ) : d.climate_trend === "Cooling" ? (
                    <TrendingDown className="h-4 w-4 text-blue-500" />
                  ) : (
                    <Minus className="h-4 w-4 text-gray-500" />
                  )}
                  <span className="font-semibold">{d.climate_trend}</span>
                </div>
                <div className="text-sm text-muted-foreground">Climate Trend</div>
              </div>
              <div className="text-center">
                <Badge variant={d.frost_risk === "High" ? "destructive" : "secondary"}>{d.frost_risk} Frost Risk</Badge>
              </div>
            </div>
          </div>
        )
      }
      case "OCO-2": {
        const d = nasaData.data as Oco2Data
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={d.co2_levels}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="co2_ppm" stroke="#7c3aed" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{d.carbon_sequestration_rate.toFixed(1)}</div>
                <div className="text-sm text-muted-foreground">Carbon Rate (t/ha/yr)</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{d.sustainability_score.toFixed(0)}</div>
                <div className="text-sm text-muted-foreground">Sustainability Score</div>
              </div>
            </div>
          </div>
        )
      }
      case "Landsat": {
        const d = nasaData.data as LandsatData
        const landUseData = Object.entries(d.land_classification).map(([key, value]) => ({
          name: key.charAt(0).toUpperCase() + key.slice(1),
          value,
        }))
        return (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={landUseData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {landUseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="text-center">
              <div className="text-2xl font-bold">{d.land_health_index.toFixed(0)}</div>
              <div className="text-sm text-muted-foreground">Land Health Index</div>
            </div>
          </div>
        )
      }
      default:
        return null
    }
  }

  const source = nasaData?.source
  const dataset = nasaData?.dataset
  const sourceLabel = source === "NASA MODIS / ORNL DAAC"
    ? "NASA MODIS · MOD13Q1"
    : source === "NASA SMAP L4 / NSIDC DAAC"
      ? "NASA SMAP L4 · 3-hourly"
      : source === "NASA GPM IMERG Early / GES DISC"
        ? "NASA GPM IMERG Early · 30-minute"
    : source === "NASA POWER API"
      ? `NASA POWER · ${dataset ?? "API"}`
      : `NASA ${dataType}`
  const locationName = needsCoordinates && coords
    ? `${coords.lat.toFixed(3)}, ${coords.lon.toFixed(3)}`
    : location

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start space-x-3">
          <div className={`p-2 rounded-lg ${config.bgColor}`}>
            <IconComponent className={`h-5 w-5 ${config.color}`} />
          </div>
          <div className="flex-1">
            <CardTitle className="flex items-center space-x-2">
              <span>{title}</span>
              <Badge variant="outline" className="text-xs">{sourceLabel}</Badge>
              {source === "synthetic-demo" && <Badge variant="secondary" className="text-xs">Synthetic demo</Badge>}
            </CardTitle>
            <CardDescription>
              {description}
              {typeof nasaData?.sourceNote === "string" && ` ${nasaData.sourceNote}`}
              {source === "synthetic-demo" && " Demo values are synthetic; this card is not showing a live satellite retrieval."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {(loading || (needsCoordinates && locating)) && (
          <div className="space-y-3">
            <Skeleton className="h-[250px] w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {needsCoordinates && !locating && !coords && (
          <Alert>
            <AlertDescription>Location could not be determined. Allow location access or check your network, then reload to retrieve local NASA data.</AlertDescription>
          </Alert>
        )}

        {!loading && !error && !locating && (!needsCoordinates || coords) && renderChart()}

        {!loading && !error && !locating && (!needsCoordinates || coords) && !nasaData?.data && (
          <Alert>
            <AlertDescription>No observations are available for this selection. Please try another date or location.</AlertDescription>
          </Alert>
        )}

        {!loading && !error && nasaData && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <span>Data Location: {locationName}</span>
              <span>Last Updated: {nasaData.timestamp ? new Date(nasaData.timestamp).toLocaleDateString() : '-'}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
