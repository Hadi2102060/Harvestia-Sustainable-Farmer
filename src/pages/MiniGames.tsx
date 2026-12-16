import { lazy, Suspense, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GameManager } from "@/components/GameManager"
import { PestDetectiveGame } from "@/components/PestDetectiveGame"
import { WeatherPatternQuiz } from "@/components/WeatherPatternQuiz"
import { StatsCard } from "@/components/StatsCard"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/hooks/useAuth"
import { useUserProgress } from "@/hooks/useUserProgress"
import { 
  Gamepad2, 
  Trophy, 
  Users,
  Target,
  Zap,
  Brain,
  Star,
  ArrowRight
} from "lucide-react"

const SustainableFarmBuilderGame = lazy(() =>
  import("@/components/SustainableFarmBuilderGame").then((module) => ({
    default: module.SustainableFarmBuilderGame,
  })),
)

const miniGames = [
  {
    id: 1,
    title: "Farm Life Unity",
    description: "Interactive farming simulation built with Unity WebGL. Plant crops, manage resources!",
    category: "Unity Game",
    difficulty: "Easy",
    duration: "15 min",
    icon: Target,
    color: "bg-green-600",
    isUnityGame: true,
    isAvailable: true,
    gameId: "farming-sim",
    gameUrl: "https://www.crazygames.com/embed/farmland"
  },
  {
    id: 2,
    title: "Crop Rotation Master",
    description: "Plan the perfect crop rotation sequence to maximize yield and soil health.",
    category: "Strategy",
    difficulty: "Easy",
    duration: "5 min",
    icon: Target,
    color: "bg-green-500",
    isUnityGame: true,
    isAvailable: true,
    gameId: "crop-rotation",
    gameUrl: "https://games.construct.net/426/latest"
  },
  {
    id: 3,
    title: "Plant Growing Game",
    description: "Interactive plant growing and gardening simulator with Unity graphics.",
    category: "Unity Game", 
    difficulty: "Easy",
    duration: "10 min",
    icon: Target,
    color: "bg-emerald-500",
    isUnityGame: true,
    isAvailable: true,
    gameId: "plant-game",
    gameUrl: "https://www.addictinggames.com/embed/html5-games/24609"
  },
  {
    id: 4,
    title: "Weather Pattern Quiz",
    description: "Test your knowledge of weather patterns and climate data interpretation.",
    category: "Quiz",
    difficulty: "Medium",
    duration: "3 min",
    icon: Brain,
    color: "bg-blue-500",
    isUnityGame: false,
    gameId: "weather-pattern-quiz",
    isAvailable: true,
    gameUrl: undefined
  },
  {
    id: 5,
    title: "Irrigation Optimization",
    description: "Use satellite data to create the most efficient irrigation schedule.",
    category: "Simulation",
    difficulty: "Hard",
    duration: "10 min",
    icon: Zap,
    color: "bg-purple-500",
    isUnityGame: false,
    gameId: "irrigation-optimization",
    gameUrl: undefined
  },
  {
    id: 6,
    title: "Pest Detective",
    description: "Identify crop diseases and pests from visual clues and symptoms.",
    category: "Educational",
    difficulty: "Medium",
    duration: "7 min",
    icon: Target,
    color: "bg-orange-500",
    isUnityGame: false,
    gameId: "pest-detective",
    isAvailable: true,
    gameUrl: undefined
  },
  {
    id: 7,
    title: "Sustainable Farm Builder",
    description: "Build a 3D eco-friendly farm with crop beds, rainwater storage, solar power, wind energy, and compost.",
    category: "Building",
    difficulty: "Easy",
    duration: "15 min",
    icon: Brain,
    color: "bg-emerald-500",
    isUnityGame: false,
    isAvailable: true,
    gameId: "sustainable-farm-builder",
    gameUrl: undefined
  },
  {
    id: 8,
    title: "NASA Data Challenge",
    description: "Analyze real NASA satellite data to make farming predictions.",
    category: "Data Analysis",
    difficulty: "Hard",
    duration: "12 min",
    icon: Zap,
    color: "bg-indigo-500",
    isUnityGame: false,
    gameId: "nasa-data-challenge",
    gameUrl: undefined
  },
  {
    id: 9,
    title: "Smart Farming Simulator",
    description: "Smart Farming Simulator is an engaging Unity WebGL game where players manage a modern farm using IoT devices and sustainable practices.",
    category: "Unity Game",
    difficulty: "Easy",
    duration: "10 min",
    icon: Target,
    color: "bg-blue-600",
    isUnityGame: true,
    isAvailable: true,
    gameId: "custom-game",
    gameUrl: "https://imtiazahmeddipto.itch.io/smartfarming"
  },
  {
    id: 10,
    title: "Solar Storm Survival",
    description: "Survive intense solar storms in this thrilling space adventure game. Navigate through dangerous cosmic weather and protect your spacecraft!",
    category: "Unity Game",
    difficulty: "Hard",
    duration: "15 min",
    icon: Zap,
    color: "bg-purple-600",
    isUnityGame: true,
    isAvailable: true,
    gameId: "solar-storm-survival",
    gameUrl: "/games/WebGL Build Solar Storm Sirvival/index.html"
  },
  {
    id: 11,
    title: "Smart Farming Simulator Pro",
    description: "Advanced farming simulation with modern agricultural techniques. Manage crops, optimize resources, and build a sustainable farm!",
    category: "Unity Game",
    difficulty: "Medium",
    duration: "20 min",
    icon: Target,
    color: "bg-green-700",
    isUnityGame: true,
    isAvailable: true,
    gameId: "smart-farming-sim-custom",
    gameUrl: "/games/WenGL Build Smart Farming Sim/index.html"
  }

]

const PEST_DETECTIVE_GAME_ID = '00000000-0000-4000-8000-000000000001'
const PEST_DETECTIVE_BEST_SCORE_KEY = 'harvestia.pest-detective.best-score'
const WEATHER_PATTERN_GAME_ID = '00000000-0000-4000-8000-000000000002'
const WEATHER_PATTERN_BEST_SCORE_KEY = 'harvestia.weather-pattern-quiz.best-score'
const SUSTAINABLE_FARM_GAME_ID = '00000000-0000-4000-8000-000000000003'
const SUSTAINABLE_FARM_BEST_SCORE_KEY = 'harvestia.sustainable-farm-builder.best-score'

interface PublicGameStats {
  totalPlayers: number
  totalPlays: number
  highestScore: number
  averageRating: number | null
  ratingCount: number
}

function getPestDetectiveBestScore(userId?: string) {
  try {
    const key = `${PEST_DETECTIVE_BEST_SCORE_KEY}.${userId || 'guest'}`
    const storedScore = Number(window.localStorage.getItem(key))
    return Number.isFinite(storedScore) ? Math.max(0, storedScore) : 0
  } catch (error) {
    console.warn('Could not load Pest Detective best score', error)
    return 0
  }
}

function getWeatherPatternBestScore(userId?: string) {
  try {
    const key = `${WEATHER_PATTERN_BEST_SCORE_KEY}.${userId || 'guest'}`
    const storedScore = Number(window.localStorage.getItem(key))
    return Number.isFinite(storedScore) ? Math.max(0, storedScore) : 0
  } catch (error) {
    console.warn('Could not load Weather Pattern Quiz best score', error)
    return 0
  }
}

function getSustainableFarmBestScore(userId?: string) {
  try {
    const key = `${SUSTAINABLE_FARM_BEST_SCORE_KEY}.${userId || 'guest'}`
    const storedScore = Number(window.localStorage.getItem(key))
    return Number.isFinite(storedScore) ? Math.max(0, storedScore) : 0
  } catch (error) {
    console.warn('Could not load Sustainable Farm Builder best score', error)
    return 0
  }
}

export default function MiniGames() {
  const { user, isGuest, fetchUserProfile } = useAuth()
  const { gameScores, updateGameScore, loading: progressLoading, error: progressError } = useUserProgress()
  const [pestGameOpen, setPestGameOpen] = useState(false)
  const [weatherQuizOpen, setWeatherQuizOpen] = useState(false)
  const [farmBuilderOpen, setFarmBuilderOpen] = useState(false)
  const [localPestBestScore, setLocalPestBestScore] = useState(0)
  const [localWeatherBestScore, setLocalWeatherBestScore] = useState(0)
  const [localFarmBuilderBestScore, setLocalFarmBuilderBestScore] = useState(0)
  const [publicStats, setPublicStats] = useState<PublicGameStats | null>(null)
  const [gameRatings, setGameRatings] = useState<Record<string, { average: number; count: number }>>({})
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [statsRefreshVersion, setStatsRefreshVersion] = useState(0)
  const currentUserId = user && !isGuest ? user.id : undefined
  const pestDatabaseScore = progressLoading || progressError
    ? 0
    : gameScores.find((game) => game.game_id === PEST_DETECTIVE_GAME_ID)?.high_score ?? 0
  const pestBestScore = Math.max(localPestBestScore, pestDatabaseScore)
  const weatherDatabaseScore = progressLoading || progressError
    ? 0
    : gameScores.find((game) => game.game_id === WEATHER_PATTERN_GAME_ID)?.high_score ?? 0
  const weatherBestScore = Math.max(localWeatherBestScore, weatherDatabaseScore)
  const farmBuilderDatabaseScore = progressLoading || progressError
    ? 0
    : gameScores.find((game) => game.game_id === SUSTAINABLE_FARM_GAME_ID)?.high_score ?? 0
  const farmBuilderBestScore = Math.max(localFarmBuilderBestScore, farmBuilderDatabaseScore)
  const games = miniGames.map((game) => ({
    ...game,
    ratingAverage: gameRatings[game.gameId]?.average,
    ratingCount: gameRatings[game.gameId]?.count ?? 0,
    highScore: game.gameId === 'pest-detective'
      ? pestBestScore
      : game.gameId === 'weather-pattern-quiz'
        ? weatherBestScore
        : game.gameId === 'sustainable-farm-builder'
          ? farmBuilderBestScore
        : undefined
  }))
  const totalGames = games.length

  useEffect(() => {
    setLocalPestBestScore(getPestDetectiveBestScore(currentUserId))
    setLocalWeatherBestScore(getWeatherPatternBestScore(currentUserId))
    setLocalFarmBuilderBestScore(getSustainableFarmBestScore(currentUserId))
  }, [currentUserId])

  useEffect(() => {
    let active = true
    const fetchGameData = async () => {
      try {
        const [statsResult, ratingsResult] = await Promise.all([
          supabase.rpc('get_public_game_stats', {}),
          supabase.rpc('get_public_game_rating_summary', {})
        ])
        if (statsResult.error) throw new Error(statsResult.error.message)
        if (ratingsResult.error) throw new Error(ratingsResult.error.message)

        const statsRow = statsResult.data[0]
        if (!statsRow) {
          throw new Error('The game statistics response was invalid.')
        }
        const ratingSummary = ratingsResult.data.map((entry) => ({
          gameKey: entry.game_key,
          ratingSum: Number(entry.rating_sum),
          ratingCount: Number(entry.rating_count),
        }))
        if (ratingSummary.some((entry) =>
          !entry.gameKey ||
          !Number.isSafeInteger(entry.ratingSum) ||
          !Number.isSafeInteger(entry.ratingCount) ||
          entry.ratingCount < 1 ||
          entry.ratingSum < entry.ratingCount ||
          entry.ratingSum > entry.ratingCount * 5
        )) {
          throw new Error('The game rating response contained invalid values.')
        }
        const ratingCount = ratingSummary.reduce((sum, entry) => sum + entry.ratingCount, 0)
        const ratingSum = ratingSummary.reduce((sum, entry) => sum + entry.ratingSum, 0)
        const nextRatings = Object.fromEntries(ratingSummary.map((entry) => [
          entry.gameKey,
          { average: entry.ratingSum / entry.ratingCount, count: entry.ratingCount },
        ]))
        const nextStats = {
          totalPlayers: Number(statsRow.total_players),
          totalPlays: Number(statsRow.total_plays),
          highestScore: Number(statsRow.highest_score),
          averageRating: ratingCount > 0 ? ratingSum / ratingCount : null,
          ratingCount,
        }
        if (
          !Number.isFinite(nextStats.totalPlayers) ||
          !Number.isFinite(nextStats.totalPlays) ||
          !Number.isFinite(nextStats.highestScore) ||
          (nextStats.averageRating !== null &&
            (!Number.isFinite(nextStats.averageRating) || nextStats.averageRating < 1 || nextStats.averageRating > 5))
        ) {
          throw new Error('The game statistics response contained invalid values.')
        }
        if (active) {
          setPublicStats(nextStats)
          setGameRatings(nextRatings)
          setStatsError(null)
        }
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : 'Could not load game statistics.'
          setStatsError(/PGRST202|schema cache|could not find the function/i.test(message)
            ? 'Apply the latest Supabase game-progress and game-ratings migrations to enable live statistics and ratings.'
            : message)
        }
      } finally {
        if (active) setStatsLoading(false)
      }
    }

    void fetchGameData()
    const intervalId = window.setInterval(() => void fetchGameData(), 30_000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [statsRefreshVersion])

  const handleGameRating = async (gameKey: string, rating: number) => {
    if (!currentUserId) {
      return { success: false, message: 'Sign in to rate games.' }
    }

    try {
      const { error } = await supabase.rpc('record_game_rating', {
        p_game_key: gameKey,
        p_rating: rating,
      })
      if (error) throw new Error(error.message)

      setStatsRefreshVersion((version) => version + 1)
      return { success: true, message: 'Thanks — your rating has been saved.' }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save your rating.'
      return {
        success: false,
        message: /PGRST202|schema cache|could not find the function/i.test(message)
          ? 'Apply the game-ratings migration in Supabase before rating games.'
          : message,
      }
    }
  }

  const handleGameClick = (game: typeof miniGames[0]) => {
    if (game.gameId === 'pest-detective') {
      setPestGameOpen(true)
      return
    }
    if (game.gameId === 'weather-pattern-quiz') {
      setWeatherQuizOpen(true)
      return
    }
    if (game.gameId === 'sustainable-farm-builder') {
      setFarmBuilderOpen(true)
      return
    }
    if (!game.isUnityGame) {
      // For non-Unity games, show coming soon message
      const message = game.category === 'Quiz' 
        ? `${game.title} - Visit the Quizzes section to test your knowledge!`
        : `${game.title} - Coming Soon! This educational game will be available in the next update.`;
      alert(message);
    } else if (game.gameUrl) {
      // For Unity games with URLs, open in new tab with better window settings
      const confirmOpen = confirm(`${game.title} will open in a new tab. Make sure to allow popups and WebGL for the best gaming experience!`);
      if (confirmOpen) {
        // Open with specific window features for better Unity game experience
        const gameWindow = window.open(
          game.gameUrl, 
          '_blank', 
          'noopener,noreferrer,width=1200,height=800,scrollbars=yes,resizable=yes'
        );
        
        // Check if window opened successfully
        if (!gameWindow || gameWindow.closed || typeof gameWindow.closed == 'undefined') {
          alert('Popup was blocked! Please allow popups for this site and try again.');
        }
      }
    } else {
      // Fallback for games without URLs
      alert(`${game.title} - Game loading functionality coming soon! We're working on integrating more Unity WebGL games.`);
    }
  };

  return (
    <div className="container py-6">
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center">
              <Gamepad2 className="h-8 w-8 mr-3 text-primary animate-float" />
              Mini Games
            </h1>
            <p className="text-muted-foreground mt-2">
              Learn through play! Test your knowledge and skills with fun interactive games
            </p>
          </div>
        </div>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Games"
          value={totalGames}
          icon={Gamepad2}
          animate={true}
        />
        <StatsCard
          title="Total Players"
          value={statsLoading ? '…' : publicStats?.totalPlayers.toLocaleString() ?? '—'}
          icon={Users}
          animate={true}
        />
        <StatsCard
          title="Avg Rating"
          value={statsLoading
            ? '…'
            : publicStats?.averageRating === null || publicStats?.averageRating === undefined
              ? '—'
              : `${publicStats.averageRating.toFixed(1)} / 5`}
          icon={Star}
          animate={true}
        />
        <StatsCard
          title="Highest Score"
          value={statsLoading ? '…' : publicStats?.highestScore.toLocaleString() ?? '—'}
          icon={Trophy}
          animate={true}
        />
        <Link
          to="/mini-games/leaderboard"
          aria-label="Open game leaderboard"
          className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Card className="h-full transition-all hover:shadow-lg hover:shadow-primary/10">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>Leaderboard</span>
                <Trophy className="h-5 w-5 text-primary" />
              </CardTitle>
              <CardDescription>View player rankings</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Open leaderboard <ArrowRight className="h-4 w-4" />
              </span>
            </CardContent>
          </Card>
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        {publicStats?.ratingCount
          ? `Average rating from ${publicStats.ratingCount} player ratings. `
          : 'No player ratings yet; sign in and rate a game to calculate the average. '}
        Global player and score totals include recorded game completions.
      </p>

      {statsError && (
        <p role="alert" className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load live game statistics: {statsError}. The page will retry automatically.
        </p>
      )}

      <div className="mb-8">
        <GameManager
          games={games}
          onGameClick={handleGameClick}
          globalStats={publicStats}
          canRateGames={Boolean(currentUserId)}
          onRateGame={handleGameRating}
        />
      </div>
      <PestDetectiveGame
        open={pestGameOpen}
        onOpenChange={setPestGameOpen}
        bestScore={pestBestScore}
        onComplete={(score) => {
          const nextBest = Math.max(pestBestScore, score)
          setLocalPestBestScore(nextBest)
          try {
            const key = `${PEST_DETECTIVE_BEST_SCORE_KEY}.${currentUserId || 'guest'}`
            window.localStorage.setItem(key, String(nextBest))
          } catch (error) {
            console.warn('Could not save Pest Detective best score', error)
          }
          if (currentUserId) {
            void updateGameScore(PEST_DETECTIVE_GAME_ID, score).then(async (saved) => {
              if (saved) await fetchUserProfile(currentUserId)
            })
          }
        }}
      />
      <WeatherPatternQuiz
        open={weatherQuizOpen}
        onOpenChange={setWeatherQuizOpen}
        bestScore={weatherBestScore}
        onComplete={(score) => {
          const nextBest = Math.max(weatherBestScore, score)
          setLocalWeatherBestScore(nextBest)
          try {
            const key = `${WEATHER_PATTERN_BEST_SCORE_KEY}.${currentUserId || 'guest'}`
            window.localStorage.setItem(key, String(nextBest))
          } catch (error) {
            console.warn('Could not save Weather Pattern Quiz best score', error)
          }
          if (currentUserId) {
            void updateGameScore(WEATHER_PATTERN_GAME_ID, score).then(async (saved) => {
              if (saved) await fetchUserProfile(currentUserId)
            })
          }
        }}
      />
      {farmBuilderOpen && (
        <Suspense fallback={<p role="status" className="p-6 text-center text-sm text-muted-foreground">Loading 3D farm…</p>}>
          <SustainableFarmBuilderGame
            open={farmBuilderOpen}
            onOpenChange={setFarmBuilderOpen}
            bestScore={farmBuilderBestScore}
            onComplete={(score) => {
              const nextBest = Math.max(farmBuilderBestScore, score)
              setLocalFarmBuilderBestScore(nextBest)
              try {
                const key = `${SUSTAINABLE_FARM_BEST_SCORE_KEY}.${currentUserId || 'guest'}`
                window.localStorage.setItem(key, String(nextBest))
              } catch (error) {
                console.warn('Could not save Sustainable Farm Builder best score', error)
              }
              if (currentUserId) {
                void updateGameScore(SUSTAINABLE_FARM_GAME_ID, score).then(async (saved) => {
                  if (saved) await fetchUserProfile(currentUserId)
                })
              }
            }}
          />
        </Suspense>
      )}
    </div>
  )
}