import { useMemo } from 'react'
import { useAchievements } from '@/hooks/useAchievements'
import { useUserProgress } from '@/hooks/useUserProgress'
import type { LocalWeatherDay } from '@/hooks/useLocalWeather'

type MoisturePoint = { date: string; moisture_percent?: number | null }
type NDVIPoint = { date: string; ndvi: number }
type PrecipitationPoint = { date: string; precipitation_mm: number }

interface DashboardStatsInput {
  series: LocalWeatherDay[]
  soilMoistureLevels: MoisturePoint[]
  ndviValues: NDVIPoint[]
  precipitationData: PrecipitationPoint[]
}

export function useDashboardStats({
  series,
  soilMoistureLevels,
  ndviValues,
  precipitationData,
}: DashboardStatsInput) {
  const { earnedIds, certCount } = useAchievements()
  const { courseProgress, storyProgress } = useUserProgress()

  const avgRootZoneMoisture = useMemo(() => {
    const values = soilMoistureLevels
      .slice(-7)
      .map(point => point.moisture_percent)
      .filter((value): value is number => typeof value === 'number' && value > -900)
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }, [soilMoistureLevels])

  const avgNDVI = useMemo(() => {
    const values = ndviValues
      .slice(-7)
      .map(point => point.ndvi)
      .filter(Number.isFinite)
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }, [ndviValues])

  const recentRain = useMemo(() => {
    const values = precipitationData
      .slice(-7)
      .map(point => point.precipitation_mm)
      .filter(Number.isFinite)
    return values.length ? values.reduce((sum, value) => sum + value, 0) : null
  }, [precipitationData])

  const achievementsCount = earnedIds.size
  const learningRecords = storyProgress.length + courseProgress.length

  const rootZoneMoistureScore = useMemo(() => {
    if (avgRootZoneMoisture == null) return null
    return Math.round(Math.max(0, Math.min(100, 100 - Math.abs(avgRootZoneMoisture - 30) * 3)))
  }, [avgRootZoneMoisture])

  const sustainabilityScore = useMemo(() => {
    const completedCourses = courseProgress.filter(course => course.completed).length
    const solarValues = series.slice(-7)
      .map(day => day.ALLSKY_SFC_SW_DWN)
      .filter((value): value is number => typeof value === 'number' && value > -900)
    const solarPoints = solarValues.length
      ? Math.round((solarValues.reduce((sum, value) => sum + value, 0) / solarValues.length) * 10)
      : 0
    return achievementsCount * 100 + completedCourses * 120 + certCount * 150 + solarPoints
  }, [achievementsCount, courseProgress, certCount, series])

  const conditionsScore = useMemo(() => {
    if (!series.length && avgRootZoneMoisture == null && avgNDVI == null && recentRain == null) return null
    const latest = series[series.length - 1]
    const clamp = (value: number) => Math.max(0, Math.min(100, value))
    const temperatureScore = typeof latest?.T2M === 'number'
      ? clamp(100 - Math.abs(latest.T2M - 24) * 6)
      : null
    const humidityScore = typeof latest?.RH2M === 'number'
      ? clamp(100 - Math.abs(latest.RH2M - 55) * 1.2)
      : null
    const windScore = typeof latest?.WS2M === 'number'
      ? clamp(100 - Math.abs(latest.WS2M - 3) * 18)
      : null
    const solarScore = typeof latest?.ALLSKY_SFC_SW_DWN === 'number'
      ? clamp((latest.ALLSKY_SFC_SW_DWN / 8) * 100)
      : null
    const moistureScore = avgRootZoneMoisture == null
      ? null
      : clamp(100 - Math.abs(avgRootZoneMoisture - 30) * 3)
    const ndviScore = avgNDVI == null
      ? null
      : clamp(((avgNDVI - 0.3) / (0.8 - 0.3)) * 100)
    const rainScore = recentRain == null
      ? null
      : clamp(100 - Math.abs(recentRain - 30) * 2)
    const availableScores = [
      temperatureScore,
      humidityScore,
      windScore,
      solarScore,
      moistureScore,
      ndviScore,
      rainScore,
    ].filter((value): value is number => value != null)
    return availableScores.length
      ? Math.round(availableScores.reduce((sum, value) => sum + value, 0) / availableScores.length)
      : null
  }, [series, avgRootZoneMoisture, avgNDVI, recentRain])

  return {
    achievementsCount,
    learningRecords,
    avgRootZoneMoisture,
    rootZoneMoistureScore,
    sustainabilityScore,
    conditionsScore,
  }
}
