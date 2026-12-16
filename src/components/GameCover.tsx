interface GameCoverProps {
  gameId: string
  title: string
}

const gameScenes: Record<string, { sky: string; terrain: string; hero: string; detail: string }> = {
  'farming-sim': { sky: '#b9e8ff', terrain: '#66a940', hero: '🚜', detail: '🌾' },
  'crop-rotation': { sky: '#c7efff', terrain: '#a77948', hero: '🌱', detail: '🌽' },
  'plant-game': { sky: '#c4f1d0', terrain: '#72b84c', hero: '🪴', detail: '🦋' },
  'weather-pattern-quiz': { sky: '#a7d9ff', terrain: '#7db64e', hero: '🌦️', detail: '🌧️' },
  'irrigation-optimization': { sky: '#bceaff', terrain: '#7daf45', hero: '💧', detail: '🌱' },
  'pest-detective': { sky: '#cff3d4', terrain: '#81b74f', hero: '🔍', detail: '🐞' },
  'sustainable-farm-builder': { sky: '#aee6f2', terrain: '#5fa94b', hero: '🏡', detail: '☀️' },
  'nasa-data-challenge': { sky: '#182b55', terrain: '#426941', hero: '🛰️', detail: '🌎' },
  'custom-game': { sky: '#b6e4ff', terrain: '#5b9e44', hero: '🚜', detail: '📡' },
  'solar-storm-survival': { sky: '#292454', terrain: '#773f65', hero: '🛸', detail: '☄️' },
  'smart-farming-sim-custom': { sky: '#b2e8ff', terrain: '#559c43', hero: '🚜', detail: '🌤️' },
}

export function GameCover({ gameId, title }: GameCoverProps) {
  const scene = gameScenes[gameId] ?? { sky: '#c7e9f2', terrain: '#6aa64b', hero: '🎮', detail: '✨' }

  return (
    <div
      role="img"
      aria-label={`${title} illustrated game scene`}
      className="relative h-36 overflow-hidden rounded-t-xl"
      style={{ background: `linear-gradient(180deg, ${scene.sky} 0%, ${scene.sky} 68%, ${scene.terrain} 68%)` }}
    >
      <div className="absolute right-6 top-4 h-10 w-10 rounded-full bg-amber-300/90 shadow-[0_0_30px_rgba(253,224,71,0.8)]" />
      <span className="absolute left-7 top-4 text-2xl drop-shadow-sm" aria-hidden="true">☁️</span>
      <span className="absolute right-16 top-9 text-xl drop-shadow-sm" aria-hidden="true">{scene.detail}</span>
      <div
        className="absolute -bottom-5 left-1/2 h-16 w-[125%] -translate-x-1/2 rounded-[50%] border-t-4 border-emerald-200/70"
        style={{ backgroundColor: scene.terrain }}
      />
      <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-6xl drop-shadow-[0_8px_8px_rgba(0,0,0,0.28)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110" aria-hidden="true">
        {scene.hero}
      </span>
      <div className="absolute bottom-2 left-3 flex gap-1 text-lg" aria-hidden="true">
        <span>🌿</span><span>🌿</span><span>🌿</span>
      </div>
      <div className="absolute bottom-2 right-3 flex gap-1 text-lg" aria-hidden="true">
        <span>🌿</span><span>🌿</span><span>🌿</span>
      </div>
    </div>
  )
}
