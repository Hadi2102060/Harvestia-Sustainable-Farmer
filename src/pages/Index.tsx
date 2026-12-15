import { FarmingCard } from "@/components/FarmingCard";
import { EnhancedFarmingCard } from "@/components/EnhancedFarmingCard";
import { StatsCard } from "@/components/StatsCard";
import { InteractiveChart } from "@/components/InteractiveChart";
import { ProgressRing } from "@/components/ProgressRing";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { useEffect, useRef, useState } from "react";
import { Button } from '@/components/ui/button'
import { useLocalWeather } from '@/hooks/useLocalWeather'
import { useGeolocationCoordinates } from '@/hooks/useGeolocationCoordinates'
import { useAuth } from '@/hooks/useAuth'
import { useUserProgress } from '@/hooks/useUserProgress'
import { useNASAData } from '@/hooks/useNASAData'
import { 
  Sprout, 
  Droplets, 
  Beef, 
  BarChart3, 
  Map, 
  BookOpen, 
  Trophy, 
  User,
  Shield,
  Heart,
  Target,
  Wind
} from "lucide-react";
import WeatherNow from '@/components/WeatherNow'
import AICropAdvisor from '@/components/AICropAdvisor'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ScanSearch, CalendarDays, CloudSun } from 'lucide-react'
import SoilMoistureNow from '@/components/SoilMoistureNow'
import DataSources from '@/components/DataSources'
import { useDashboardStats } from '@/hooks/useDashboardStats'
import SimulationPromo from '@/components/SimulationPromo'

const Index = () => {
  const {
    coords,
    loading: locating,
  } = useGeolocationCoordinates()
  const {
    last,
    series,
    loading: weatherLoading,
    error: weatherError,
    refresh: refreshWeather,
  } = useLocalWeather(coords, locating)
  const { courseProgress, storyProgress } = useUserProgress()
  const { fetchMODISData, fetchSoilMoistureData, fetchPrecipitationData, fetchNASAData } = useNASAData()
  
  // Refs for quick action smooth scroll
  const { t } = useTranslation()
  const navigate = useNavigate()
  const weatherRef = useRef<HTMLDivElement | null>(null)

  const handleModuleClick = (moduleId: string) => {
    switch (moduleId) {
      case 'crops':
        navigate('/disease-scanner');
        break;
      case 'irrigation':
        navigate('/simulation');
        break;
      case 'livestock':
        navigate('/livestock-grazing');
        break;
      case 'analytics':
        analyticsRef.current?.scrollIntoView({ behavior: 'smooth' });
        break;
      case 'mapping':
        navigate('/field-mapping');
        break;
      case 'learning':
        navigate('/courses');
        break;
      default:
        navigate('/courses');
    }
  };
  const analyticsRef = useRef<HTMLDivElement | null>(null)
  const farmHealthRef = useRef<HTMLDivElement | null>(null)
  const { profile, user } = useAuth()

  const [ndviSeries, setNdviSeries] = useState<Array<{ date: string; ndvi: number }>>([])
  const [soilMoistureSeries, setSoilMoistureSeries] = useState<Array<{ date: string; moisture_percent?: number | null }>>([])
  const [soilMoistureSource, setSoilMoistureSource] = useState<'smap' | 'power' | null>(null)
  const [precipitationSeries, setPrecipitationSeries] = useState<Array<{ date: string; precipitation_mm: number }>>([])
  const [satelliteLoading, setSatelliteLoading] = useState(false)
  const [satelliteRefresh, setSatelliteRefresh] = useState(0)
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setNdviSeries([])
      setSoilMoistureSeries([])
      setSoilMoistureSource(null)
      setPrecipitationSeries([])
      if (!coords || locating) {
        setSatelliteLoading(false)
        return
      }

      setSatelliteLoading(true)
      const loc = `${coords.lat.toFixed(3)},${coords.lon.toFixed(3)}`
      try {
        const [modis, smap, gpm] = await Promise.all([
          fetchMODISData(coords.lat, coords.lon, loc) as Promise<{ data?: { ndvi_values?: { date: string; ndvi: number }[] } } | null>,
          fetchSoilMoistureData(coords.lat, coords.lon, loc) as Promise<{ data?: { soil_moisture_levels?: Array<{ date: string; moisture_percent?: number | null }> } } | null>,
          fetchPrecipitationData(coords.lat, coords.lon, loc) as Promise<{ data?: { precipitation_data?: Array<{ date: string; precipitation_mm: number }> } } | null>,
        ])
        if (cancelled) return
        setNdviSeries(modis?.data?.ndvi_values ?? [])
        let moisturePoints = smap?.data?.soil_moisture_levels ?? []
        let moistureSource: 'smap' | 'power' | null = moisturePoints.length ? 'smap' : null
        if (!moisturePoints.length) {
          const powerWetness = await fetchNASAData({
            dataType: 'NASA_POWER_SOIL_MOISTURE',
            latitude: coords.lat,
            longitude: coords.lon,
            location: loc,
          }) as { data?: { soil_moisture_levels?: Array<{ date: string; moisture_percent?: number | null }> } } | null
          if (cancelled) return
          moisturePoints = powerWetness?.data?.soil_moisture_levels ?? []
          if (moisturePoints.length) moistureSource = 'power'
        }
        setSoilMoistureSeries(moisturePoints)
        setSoilMoistureSource(moistureSource)
        setPrecipitationSeries(gpm?.data?.precipitation_data ?? [])
      } catch (error) {
        console.error('Could not load homepage NASA observations', error)
      } finally {
        if (!cancelled) setSatelliteLoading(false)
      }
    }
    void run()
    return () => { cancelled = true }
  }, [coords, locating, fetchMODISData, fetchSoilMoistureData, fetchPrecipitationData, fetchNASAData, satelliteRefresh])

  const latestSoilMoisture = [...soilMoistureSeries].reverse().find(
    point => typeof point.moisture_percent === 'number' && point.moisture_percent > -900,
  ) ?? null
  const latestPrecipitation = precipitationSeries[precipitationSeries.length - 1] ?? null
  const latestSolar = [...series].reverse().find(
    day => typeof day.ALLSKY_SFC_SW_DWN === 'number' && day.ALLSKY_SFC_SW_DWN > -900,
  ) ?? null
  const soilMoistureObservation = latestSoilMoisture && typeof latestSoilMoisture.moisture_percent === 'number'
    ? { date: latestSoilMoisture.date, value: latestSoilMoisture.moisture_percent }
    : null
  const precipitationObservation = latestPrecipitation
    ? { date: latestPrecipitation.date, value: latestPrecipitation.precipitation_mm }
    : null
  const {
    achievementsCount,
    learningRecords,
    avgRootZoneMoisture,
    rootZoneMoistureScore,
    sustainabilityScore,
    conditionsScore,
  } = useDashboardStats({
    series,
    soilMoistureLevels: soilMoistureSeries,
    ndviValues: ndviSeries,
    precipitationData: precipitationSeries,
  })
  const refreshHomeData = () => {
    refreshWeather()
    setSatelliteRefresh(version => version + 1)
  }

  const ndviData = ndviSeries.slice(-14).map(d => ({
    day: d.date,
    ndvi: d.ndvi,
  }))

  // Weekly Temperature (NASA POWER) with toggles for unit and range
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C')
  const [tempRange, setTempRange] = useState<7 | 14 | 30>(7)
  const toUnit = (c: number) => tempUnit === 'C' ? c : (c * 9) / 5 + 32
  const lastN = (series && series.length > 0) ? series.slice(-tempRange) : []
  const weatherData = lastN.map(d => ({
    day: d.date,
    temp: typeof d.T2M === 'number' ? Number(toUnit(d.T2M).toFixed(2)) : null
  }))
  const weekAvg = (() => {
    const vals = weatherData.map(d => d.temp).filter((v): v is number => typeof v === 'number')
    if (!vals.length) return null
    const sum = vals.reduce((a, b) => a + b, 0)
    return Number((sum / vals.length).toFixed(2))
  })()

  const conditionLabel = typeof conditionsScore === 'number'
    ? (conditionsScore >= 80 ? 'Excellent' : conditionsScore >= 65 ? 'Good' : conditionsScore >= 45 ? 'Fair' : 'Poor')
    : 'No NASA observations'
  const nasaPowerObservationCount = series.reduce((count, day) => (
    count + [day.T2M, day.RH2M, day.WS2M, day.ALLSKY_SFC_SW_DWN]
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value)).length
  ), 0)

  const farmingModules = [
    {
      id: "crops",
      title: "Crop Management",
      description: "Monitor crop conditions with NASA satellite observations and weather data; these are not real-time field sensors",
      icon: <Sprout className="h-8 w-8" />,
      color: "primary" as const,
      stats: [
        { label: "Learning records", value: String(learningRecords) },
        { label: "Environmental index", value: typeof conditionsScore === 'number' ? `${conditionsScore}%` : '—' }
      ],
      features: [
        { label: "Satellite condition index", onClick: () => farmHealthRef.current?.scrollIntoView({ behavior: 'smooth' }) },
        { label: "Predictive yield analysis", onClick: () => navigate('/simulation') },
        { label: "Disease detection alerts", onClick: () => navigate('/disease-scanner') }
      ]
    },
    {
      id: "irrigation", 
      title: "Smart Irrigation",
      description: "Precision water management informed by NASA SMAP root-zone moisture and NASA POWER weather data",
      icon: <Droplets className="h-8 w-8" />,
      color: "accent" as const,
      stats: [
        { label: "SMAP 7-reading mean", value: typeof avgRootZoneMoisture === 'number' ? `${avgRootZoneMoisture.toFixed(1)}%` : '—' },
        { label: "Moisture score (heuristic)", value: typeof rootZoneMoistureScore === 'number' ? `${rootZoneMoistureScore}%` : '—' }
      ],
      features: [
        { label: "Automated scheduling", onClick: () => navigate('/crop-calendar') },
        { label: "Soil moisture tracking", onClick: () => weatherRef.current?.scrollIntoView({ behavior: 'smooth' }) },
        { label: "Weather integration", onClick: () => navigate('/simulation') }
      ]
    },
    {
      id: "livestock",
      title: "Livestock Grazing",
      description: "Optimize pasture management and animal health through satellite vegetation monitoring",
      icon: <Beef className="h-8 w-8" />,
      color: "secondary" as const,
      stats: [
        { label: "Pastures", value: '—' },
        { label: "Environmental index", value: typeof conditionsScore === 'number' ? `${conditionsScore}%` : '—' }
      ],
      features: [
        { label: "Grazing rotation planning", onClick: () => navigate('/livestock-grazing') },
        { label: "Vegetation health tracking", onClick: () => navigate('/livestock-grazing') },
        { label: "Animal location monitoring", onClick: () => navigate('/livestock-grazing') }
      ]
    },
    {
      id: "analytics",
      title: "Farm Analytics", 
      description: "Data insights and reporting from available NASA climate and satellite observations",
      icon: <BarChart3 className="h-8 w-8" />,
      color: "muted" as const,
      stats: [
        { label: "NASA POWER observations", value: String(nasaPowerObservationCount) },
        { label: "Available NASA POWER days", value: String(series.length) }
      ],
      features: [
        { label: "Predictive modeling", onClick: () => navigate('/simulation') },
        { label: "Trend analysis", onClick: () => analyticsRef.current?.scrollIntoView({ behavior: 'smooth' }) },
        { label: "Custom reports", onClick: () => navigate('/results') }
      ]
    },
    {
      id: "mapping",
      title: "Field Mapping",
      description: "Interactive high-resolution satellite imagery analysis with boundary detection and change monitoring",
      icon: <Map className="h-8 w-8" />,
      color: "primary" as const,
      stats: [
        { label: "Resolution", value: "10cm" },
        { label: "Updates", value: "Daily" }
      ],
      features: [
        { label: "Boundary mapping", onClick: () => navigate('/field-mapping') },
        { label: "Change detection", onClick: () => navigate('/field-mapping') },
        { label: "3D visualization", onClick: () => navigate('/field-mapping') }
      ]
    },
    {
      id: "learning",
      title: "Farming Guide",
      description: "Interactive learning platform with courses, tutorials, and expert guidance for sustainable practices",
      icon: <BookOpen className="h-8 w-8" />,
      color: "accent" as const,
      stats: [
        { label: "Courses", value: String(courseProgress.length || 0) },
        { label: "Progress", value: (() => {
          const total = Math.max(1, courseProgress.length || 0)
          const sum = courseProgress.reduce((acc, c) => acc + (c.progress || 0), 0)
          const avg = Math.round(sum / total)
          return `${avg}%`
        })() }
      ],
      features: [
        { label: "Expert-led courses", onClick: () => navigate('/courses') },
        { label: "Practical tutorials", onClick: () => navigate('/story') },
        { label: "Community forum", onClick: () => navigate('/community') }
      ]
    }
  ];

  return (
    <main className="container mx-auto px-4 py-8 space-y-8">
      {/* Welcome Section */}
      <div className="text-center space-y-6 animate-fade-in">
        <div className="relative">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent animate-float">
            🌾 HARVESTIA 🛰️
          </h1>
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 blur-3xl -z-10"></div>
        </div>
        <p className="text-2xl font-medium text-muted-foreground">
          {t('dashboard.welcomeBack')}, <span className="text-primary font-bold">{profile?.display_name || user?.email?.split('@')[0] || t('dashboard.guestExplorer')}!</span> 
        </p>
        <p className="text-lg text-foreground/80 max-w-3xl mx-auto leading-relaxed">
          {t('dashboard.heroSubtitle')}
        </p>
        
      </div>

      {/* Quick Actions Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => weatherRef.current?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-3 rounded-xl border bg-card p-4 text-left hover:border-primary/50 hover:bg-primary/5 transition-colors min-h-[64px]"
        >
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CloudSun className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold text-sm">{t('dashboard.weatherTitle')}</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.weatherDesc')}</div>
          </div>
        </button>

        <Link
          to="/disease-scanner"
          className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary/50 hover:bg-primary/5 transition-colors min-h-[64px]"
        >
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ScanSearch className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold text-sm">{t('dashboard.scannerTitle')}</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.scannerDesc')}</div>
          </div>
        </Link>

        <Link
          to="/crop-calendar"
          className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary/50 hover:bg-primary/5 transition-colors min-h-[64px]"
        >
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold text-sm">{t('dashboard.calendarTitle')}</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.calendarDesc')}</div>
          </div>
        </Link>
      </section>

      {/* Simulation Promo */}
      <SimulationPromo />

        {/* Live local conditions and soil moisture */}
        <section id="environmental-data" ref={weatherRef} className="grid md:grid-cols-2 gap-4 scroll-mt-24">
          <WeatherNow
            coords={coords}
            last={last}
            solar={latestSolar}
            loading={weatherLoading}
            error={weatherError ? String(weatherError) : null}
          />
          <SoilMoistureNow
            coords={coords}
            last={latestSoilMoisture}
            loading={satelliteLoading}
            source={soilMoistureSource}
          />
        </section>

        {/* Rule-based NASA Crop & Weather Advisor */}
        <section>
          <AICropAdvisor
            weather={last}
            soilMoisture={soilMoistureObservation}
            soilMoistureSource={soilMoistureSource}
            precipitation={precipitationObservation}
            loading={locating || weatherLoading || satelliteLoading}
            onRefresh={refreshHomeData}
          />
        </section>

        

        {/* Enhanced Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatsCard
            title={t('dashboard.learningRecords')}
            value={learningRecords}
            icon={Map}
          />
          <StatsCard
            title={soilMoistureSource === 'power' ? 'NASA POWER Wetness Score (heuristic)' : 'SMAP Moisture Score (heuristic)'}
            value={typeof rootZoneMoistureScore === 'number' ? `${rootZoneMoistureScore}%` : '—'}
            icon={Droplets}
          />
          <StatsCard
            title="Sustainability Points"
            value={sustainabilityScore}
            icon={Shield}
          />
          <StatsCard
            title="Achievements"
            value={achievementsCount}
            icon={Trophy}
          />
          <p className="col-span-2 md:col-span-4 text-xs text-muted-foreground">
            Moisture score = clamp(100 − 3 × |root-zone wetness − 30%|, 0–100); 30% is a generic threshold, not a crop-specific target. The source may be SMAP or NASA POWER GWETROOT.
            Sustainability points = 100 × achievements + 120 × completed courses + 150 × certificates + 10 × recent mean NASA POWER solar exposure.
            These are product heuristics, not measured efficiency or satellite accuracy.
          </p>
        </section>

        {/* Progress Overview */}
        <section className="grid md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-card to-primary/5 p-6 rounded-xl border border-primary/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Learning Progress</h3>
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            {(() => {
              const started = courseProgress.length
              const done = courseProgress.filter(c => c.completed).length
              const pct = started > 0 ? Math.round((done / started) * 100) : 0
              return (
                <>
                  <div className="flex items-center justify-center">
                    <ProgressRing progress={pct} size={100} />
                  </div>
                  <p className="text-center text-sm text-muted-foreground mt-2">
                    {started > 0 ? (
                      `${done} of ${started} courses completed`
                    ) : (
                      <Link to="/courses" className="text-primary hover:underline">
                        Start a course to track progress →
                      </Link>
                    )}
                  </p>
                </>
              )
            })()}
          </div>
          
          <div ref={farmHealthRef} className="bg-gradient-to-br from-card to-accent/5 p-6 rounded-xl border border-accent/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Environmental Conditions (heuristic)</h3>
              <Heart className="h-5 w-5 text-accent" />
            </div>
            <div className="flex items-center justify-center">
              {typeof conditionsScore === 'number'
                ? <ProgressRing progress={conditionsScore} size={100} color="hsl(var(--accent))" />
                : <span className="text-2xl font-bold text-muted-foreground">—</span>}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-2">
              {conditionLabel}
            </p>
            <p className="text-center text-xs text-muted-foreground mt-1">
              Mean of available normalized NASA POWER, SMAP, MODIS, and GPM readings; not a direct field-health measurement.
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-card to-secondary/5 p-6 rounded-xl border border-secondary/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Weekly Goals</h3>
              <Target className="h-5 w-5 text-secondary" />
            </div>
            {(() => {
              const started = storyProgress.length
              const done = storyProgress.filter(s => s.status === 'completed').length
              const pct = started > 0 ? Math.round((done / started) * 100) : 0
              return (
                <>
                  <div className="flex items-center justify-center">
                    <ProgressRing progress={pct} size={100} color="hsl(var(--secondary))" />
                  </div>
                  <p className="text-center text-sm text-muted-foreground mt-2">
                    {started > 0 ? (
                      `${done} of ${started} goals achieved`
                    ) : (
                      <Link to="/story" className="text-primary hover:underline">
                        Start Story Journey to set goals →
                      </Link>
                    )}
                  </p>
                </>
              )
            })()}
          </div>
        </section>

        {/* Data Visualizations */}
        <section ref={analyticsRef} className="grid md:grid-cols-2 gap-6">
          {ndviData.length ? (
            <InteractiveChart
              title="Vegetation (NDVI) Trend"
              description="NASA MODIS MOD13Q1 16-day NDVI index (0–1)"
              data={ndviData}
              xKey="day"
              yKey="ndvi"
              type="line"
            />
          ) : (
            <div className="flex min-h-[280px] items-center justify-center rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
              {coords ? "No valid MODIS NDVI observations are available for this location yet." : "Allow location access to load live MODIS NDVI for your area."}
            </div>
          )}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Button size="sm" variant={tempUnit === 'C' ? 'default' : 'outline'} onClick={() => setTempUnit('C')}>°C</Button>
                <Button size="sm" variant={tempUnit === 'F' ? 'default' : 'outline'} onClick={() => setTempUnit('F')}>°F</Button>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant={tempRange === 7 ? 'default' : 'outline'} onClick={() => setTempRange(7)}>7d</Button>
                <Button size="sm" variant={tempRange === 14 ? 'default' : 'outline'} onClick={() => setTempRange(14)}>14d</Button>
                <Button size="sm" variant={tempRange === 30 ? 'default' : 'outline'} onClick={() => setTempRange(30)}>30d</Button>
              </div>
            </div>
            <InteractiveChart
              title="Weekly Temperature"
              description={weekAvg != null ? `NASA POWER daily readings · ${tempRange}-day mean ${weekAvg}°${tempUnit}` : "No valid NASA POWER temperature readings for this range"}
              data={weatherData}
              xKey="day"
              yKey="temp"
              type="bar"
              color="hsl(var(--accent))"
            />
          </div>
        </section>

        {/* Enhanced Farming Modules Grid */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Explore Your Smart Farm
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Discover powerful modules designed to transform your farming operations with cutting-edge technology
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {farmingModules.map((module, index) => (
              <div key={module.id} style={{ animationDelay: `${index * 0.1}s` }}>
                <EnhancedFarmingCard
                  title={module.title}
                  description={module.description}
                  icon={module.icon}
                  color={module.color}
                  stats={module.stats}
                  features={module.features}
                  onClick={() => handleModuleClick(module.id)}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Data Sources */}
        <section>
          <DataSources />
        </section>

        {/* Quick Actions */}
        <section className="bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 p-6 rounded-xl border border-primary/20">
          <h3 className="text-xl font-semibold mb-4 flex items-center">
            Quick links
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button onClick={() => weatherRef.current?.scrollIntoView({ behavior: 'smooth' })} className="flex items-center justify-between p-3 bg-white/50 dark:bg-black/20 rounded-lg hover:bg-white/80 dark:hover:bg-black/40 transition-all duration-300 hover:scale-105 border border-primary/20">
              <span className="text-sm font-medium">Weather</span>
            </button>
            <button onClick={() => analyticsRef.current?.scrollIntoView({ behavior: 'smooth' })} className="flex items-center justify-between p-3 bg-white/50 dark:bg-black/20 rounded-lg hover:bg-white/80 dark:hover:bg-black/40 transition-all duration-300 hover:scale-105 border border-accent/20">
              <BarChart3 className="h-4 w-4 text-accent" />
              <span className="text-sm font-medium">Analytics</span>
            </button>
            <button onClick={() => weatherRef.current?.scrollIntoView({ behavior: 'smooth' })} className="flex items-center justify-between p-3 bg-white/50 dark:bg-black/20 rounded-lg hover:bg-white/80 dark:hover:bg-black/40 transition-all duration-300 hover:scale-105 border border-secondary/20">
              <Wind className="h-4 w-4 text-secondary" />
              <span className="text-sm font-medium">Wind</span>
            </button>
            <button onClick={() => farmHealthRef.current?.scrollIntoView({ behavior: 'smooth' })} className="flex items-center justify-between p-3 bg-white/50 dark:bg-black/20 rounded-lg hover:bg-white/80 dark:hover:bg-black/40 transition-all duration-300 hover:scale-105 border border-primary/20">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Alerts</span>
            </button>
          </div>
        </section>

      {/* Enhanced Footer */}
      <footer className="text-center pt-12 pb-6 border-t border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-2 text-2xl">
            <span className="animate-bounce-subtle">🌱</span>
            <span className="animate-bounce-subtle" style={{animationDelay: '0.1s'}}>📊</span>
            <span className="animate-bounce-subtle" style={{animationDelay: '0.2s'}}>🛰️</span>
            <span className="animate-bounce-subtle" style={{animationDelay: '0.3s'}}>🌾</span>
          </div>
          <p className="text-sm text-muted-foreground font-medium">
            Explore • Learn • Discover • Harvest • Sustain
          </p>
          <p className="text-xs text-muted-foreground/70">
            Powered by NASA Earth Science Data & AI Technology
          </p>
        </div>
      </footer>
    </main>
  );
};

export default Index;
