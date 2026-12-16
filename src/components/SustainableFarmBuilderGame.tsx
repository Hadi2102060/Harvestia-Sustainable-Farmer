import { useEffect, useState } from 'react'
import { CheckCircle2, CloudSun, Droplets, Leaf, RotateCcw, Sun, Trophy, Wind } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { SustainableFarmBuilderScene } from '@/components/SustainableFarmBuilderScene'
import {
  calculateSustainableFarmScore,
  SUSTAINABLE_FARM_MAX_SCORE,
  SUSTAINABLE_FARM_STRUCTURES,
  type FarmPlacements,
  type FarmStructureId,
} from '@/lib/sustainableFarmBuilder'

interface SustainableFarmBuilderGameProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bestScore: number
  onComplete: (score: number) => void
}

const structureIcons = {
  'crop-bed': Leaf,
  'solar-array': Sun,
  'rain-tank': Droplets,
  'wind-turbine': Wind,
  compost: CloudSun,
}

const MINIMUM_BUILDINGS_TO_FINISH = 3

export function SustainableFarmBuilderGame({
  open,
  onOpenChange,
  bestScore,
  onComplete,
}: SustainableFarmBuilderGameProps) {
  const [placements, setPlacements] = useState<FarmPlacements>({})
  const [selectedStructure, setSelectedStructure] = useState<FarmStructureId>('crop-bed')
  const [complete, setComplete] = useState(false)
  const [sceneError, setSceneError] = useState<string | null>(null)
  const [message, setMessage] = useState('Choose a structure, then place it on an empty field plot.')

  const placementCount = Object.values(placements).filter(Boolean).length
  const usedStructures = new Set(Object.values(placements))
  const score = calculateSustainableFarmScore(placements)
  const progress = (placementCount / SUSTAINABLE_FARM_STRUCTURES.length) * 100

  useEffect(() => {
    if (open) {
      setPlacements({})
      setSelectedStructure('crop-bed')
      setComplete(false)
      setSceneError(null)
      setMessage('Choose a structure, then place it on an empty field plot.')
    }
  }, [open])

  const placeStructure = (plotIndex: number) => {
    if (complete) return
    if (placements[plotIndex]) {
      setMessage('That plot is occupied. Choose an empty plot for your next structure.')
      return
    }
    if (usedStructures.has(selectedStructure)) {
      setMessage('You have already placed that structure. Select another one.')
      return
    }

    const nextPlacements = { ...placements, [plotIndex]: selectedStructure }
    setPlacements(nextPlacements)
    const nextStructure = SUSTAINABLE_FARM_STRUCTURES.find((structure) =>
      !Object.values(nextPlacements).includes(structure.id),
    )
    if (nextStructure) setSelectedStructure(nextStructure.id)
    setMessage(`${SUSTAINABLE_FARM_STRUCTURES.find((structure) => structure.id === selectedStructure)?.name} added. Keep building to earn eco-bonuses.`)
  }

  const finishFarm = () => {
    if (placementCount < MINIMUM_BUILDINGS_TO_FINISH || complete) return
    setComplete(true)
    onComplete(score)
  }

  const playAgain = () => {
    setPlacements({})
    setSelectedStructure('crop-bed')
    setComplete(false)
    setMessage('Choose a structure, then place it on an empty field plot.')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700">
              <Leaf className="h-5 w-5" />
            </span>
            <Badge variant="secondary">Interactive 3D farm · 5 structures</Badge>
          </div>
          <DialogTitle className="text-2xl">Sustainable Farm Builder</DialogTitle>
          <DialogDescription>
            Build a balanced farm in 3D. Combine crops with stored rainwater and renewable energy for bonus points.
          </DialogDescription>
        </DialogHeader>

        {complete ? (
          <div className="space-y-5 py-5 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-700">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Your farm is ready!</h3>
              <p className="mt-1 text-muted-foreground">
                You placed {placementCount} sustainable structures and earned {score} points.
              </p>
            </div>
            <Card className="mx-auto max-w-sm text-left">
              <CardContent className="flex items-center justify-between p-4">
                <span className="text-sm text-muted-foreground">Farm score</span>
                <span className="text-2xl font-bold text-primary">{score}</span>
              </CardContent>
              <CardContent className="flex items-center justify-between border-t p-4">
                <span className="text-sm text-muted-foreground">Best score</span>
                <span className="font-semibold">{Math.max(bestScore, score)}</span>
              </CardContent>
            </Card>
            <p className="mx-auto max-w-lg text-sm text-muted-foreground">
              Crop beds paired with a rain tank and solar power paired with a wind turbine earn extra eco-bonus points.
            </p>
            <Button onClick={playAgain}><RotateCcw className="mr-2 h-4 w-4" />Build another farm</Button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-2">
              <div className="relative h-[380px] overflow-hidden rounded-2xl border bg-sky-100">
                <SustainableFarmBuilderScene
                  placements={placements}
                  onPlotClick={placeStructure}
                  onSceneError={setSceneError}
                />
                <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-background/85 px-3 py-1 text-xs font-semibold shadow">
                  🌤️ GREEN VALLEY · 3D
                </div>
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/85 px-3 py-1 text-center text-xs shadow">
                  Drag to rotate · scroll to zoom · click an empty plot to build
                </div>
              </div>
              {sceneError && (
                <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
                  <p role="alert" className="text-sm text-amber-900">{sceneError}</p>
                  <div className="grid grid-cols-4 gap-2" aria-label="Accessible farm plots">
                    {Array.from({ length: 16 }, (_, index) => {
                      const placedId = placements[index]
                      const structure = SUSTAINABLE_FARM_STRUCTURES.find((item) => item.id === placedId)
                      return (
                        <Button
                          key={index}
                          type="button"
                          variant={placedId ? 'secondary' : 'outline'}
                          className="h-12 px-1"
                          aria-label={structure ? `Plot ${index + 1}: ${structure.name}` : `Empty plot ${index + 1}`}
                          onClick={() => placeStructure(index)}
                        >
                          {structure?.emoji ?? '🟫'}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              )}
              <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
            </div>

            <aside className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center justify-between">
                    <span>Farm score</span>
                    <span>{placementCount} / {SUSTAINABLE_FARM_STRUCTURES.length} built</span>
                  </CardDescription>
                  <CardTitle className="text-3xl">{score}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {SUSTAINABLE_FARM_MAX_SCORE}</span></CardTitle>
                </CardHeader>
                <CardContent><Progress value={progress} aria-label="Farm building progress" /></CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Choose a structure</CardTitle>
                  <CardDescription>Each structure can be built once.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {SUSTAINABLE_FARM_STRUCTURES.map((structure) => {
                    const Icon = structureIcons[structure.id]
                    const used = usedStructures.has(structure.id)
                    return (
                      <Button
                        key={structure.id}
                        type="button"
                        variant={selectedStructure === structure.id ? 'default' : 'outline'}
                        className="h-auto w-full justify-start gap-3 whitespace-normal py-2 text-left"
                        disabled={used || complete}
                        onClick={() => setSelectedStructure(structure.id)}
                      >
                        {used
                          ? <CheckCircle2 className="h-4 w-4 shrink-0" />
                          : <Icon className="h-4 w-4 shrink-0" />}
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{structure.name}</span>
                          <span className="block text-xs opacity-80">{structure.description}</span>
                        </span>
                        <span className="shrink-0 text-xs">+{structure.score}</span>
                      </Button>
                    )
                  })}
                </CardContent>
              </Card>

              <Button
                type="button"
                className="w-full"
                onClick={finishFarm}
                disabled={placementCount < MINIMUM_BUILDINGS_TO_FINISH}
              >
                <Trophy className="mr-2 h-4 w-4" />
                {placementCount < MINIMUM_BUILDINGS_TO_FINISH
                  ? `Place ${MINIMUM_BUILDINGS_TO_FINISH - placementCount} more to finish`
                  : 'Finish farm'}
              </Button>
            </aside>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
