export function calculateScenarioScore(yieldAmount: number, targetYield: number, soilMoisture: number): number {
  const yieldScore = Math.min(100, (yieldAmount / targetYield) * 100)
  const moistureScore = soilMoisture > 20 ? 100 : (soilMoisture / 20) * 100
  return (yieldScore + moistureScore) / 2
}
