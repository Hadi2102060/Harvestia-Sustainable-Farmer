export type FarmStructureId = 'crop-bed' | 'solar-array' | 'rain-tank' | 'wind-turbine' | 'compost'

export interface FarmStructure {
  id: FarmStructureId
  name: string
  description: string
  score: number
  emoji: string
}

export const SUSTAINABLE_FARM_STRUCTURES: FarmStructure[] = [
  { id: 'crop-bed', name: 'Crop beds', description: 'Grow diverse crops.', score: 100, emoji: '🌱' },
  { id: 'solar-array', name: 'Solar array', description: 'Power the farm with sunlight.', score: 110, emoji: '☀️' },
  { id: 'rain-tank', name: 'Rain tank', description: 'Store rainwater for dry days.', score: 120, emoji: '💧' },
  { id: 'wind-turbine', name: 'Wind turbine', description: 'Generate renewable energy.', score: 110, emoji: '🌬️' },
  { id: 'compost', name: 'Compost', description: 'Return nutrients to the soil.', score: 110, emoji: '♻️' },
]

export type FarmPlacements = Partial<Record<number, FarmStructureId>>

export function calculateSustainableFarmScore(placements: FarmPlacements): number {
  const placed = Object.values(placements).filter((value): value is FarmStructureId => value !== undefined)
  const placedIds = new Set(placed)
  const baseScore = placed.reduce((score, id) => {
    return score + (SUSTAINABLE_FARM_STRUCTURES.find((structure) => structure.id === id)?.score ?? 0)
  }, 0)
  const waterBonus = placedIds.has('crop-bed') && placedIds.has('rain-tank') ? 25 : 0
  const renewableBonus = placedIds.has('solar-array') && placedIds.has('wind-turbine') ? 25 : 0

  return Math.min(600, baseScore + waterBonus + renewableBonus)
}

export const SUSTAINABLE_FARM_MAX_SCORE = 600
