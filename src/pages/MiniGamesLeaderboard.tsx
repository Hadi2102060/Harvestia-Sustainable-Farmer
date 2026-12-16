import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/integrations/supabase/client'

interface LeaderboardEntry {
  rankNumber: number
  playerLabel: string
  totalScore: number
  gamesPlayed: number
}

export default function MiniGamesLeaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const fetchLeaderboard = async () => {
      try {
        const { data, error: rpcError } = await supabase.rpc('get_public_game_leaderboard', { p_limit: 50 })
        if (rpcError) throw new Error(rpcError.message)

        const nextEntries = data.map((entry) => ({
          rankNumber: Number(entry.rank_number),
          playerLabel: entry.player_label,
          totalScore: Number(entry.total_score),
          gamesPlayed: Number(entry.games_played),
        }))
        if (nextEntries.some((entry) =>
          !Number.isInteger(entry.rankNumber) ||
          !entry.playerLabel ||
          !Number.isFinite(entry.totalScore) ||
          !Number.isFinite(entry.gamesPlayed)
        )) {
          throw new Error('The leaderboard contains invalid values.')
        }

        if (active) {
          setEntries(nextEntries)
          setError(null)
        }
      } catch (fetchError) {
        if (active) {
          setError(fetchError instanceof Error ? fetchError.message : 'Could not load the leaderboard.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void fetchLeaderboard()
    const intervalId = window.setInterval(() => void fetchLeaderboard(), 30_000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  return (
    <div className="container max-w-4xl py-6">
      <Button asChild variant="ghost" className="mb-4 px-0">
        <Link to="/mini-games"><ArrowLeft className="mr-2 h-4 w-4" />Back to Mini Games</Link>
      </Button>

      <div className="mb-8">
        <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
          <Trophy className="h-8 w-8 text-primary" />
          Game Leaderboard
        </h1>
        <p className="mt-2 text-muted-foreground">
          Top players ranked by recorded total points. Public profile display names are shown; players without one get a generated label.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top 50 players</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load the leaderboard: {error}. Apply the latest Supabase game-progress migration and try again.
            </p>
          ) : loading ? (
            <p className="text-sm text-muted-foreground">Loading leaderboard…</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No recorded scores yet. Sign in and complete a playable game to appear here.
            </p>
          ) : (
            <ol className="divide-y">
              {entries.map((entry) => (
                <li key={`${entry.rankNumber}-${entry.playerLabel}`} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {entry.rankNumber}
                    </span>
                    <span className="truncate font-medium">{entry.playerLabel}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{entry.totalScore.toLocaleString()} pts</p>
                    <p className="text-xs text-muted-foreground">{entry.gamesPlayed} plays</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
