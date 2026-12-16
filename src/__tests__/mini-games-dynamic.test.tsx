import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import MiniGames from '@/pages/MiniGames'
import MiniGamesLeaderboard from '@/pages/MiniGamesLeaderboard'
import { WEATHER_PATTERN_QUESTIONS } from '@/lib/weatherPatternQuiz'

const { rpcMock, auth, updateGameScoreMock, fetchUserProfileMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  auth: { user: null as { id: string } | null, isGuest: true },
  updateGameScoreMock: vi.fn(),
  fetchUserProfileMock: vi.fn(),
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ ...auth, fetchUserProfile: fetchUserProfileMock }),
}))

vi.mock('@/hooks/useUserProgress', () => ({
  useUserProgress: () => ({
    gameScores: [],
    updateGameScore: updateGameScoreMock,
    loading: false,
    error: null,
  }),
}))

vi.mock('@/components/SustainableFarmBuilderScene', () => ({
  SustainableFarmBuilderScene: ({ onPlotClick }: { onPlotClick: (plotIndex: number) => void }) => (
    <div>
      {Array.from({ length: 16 }, (_, index) => (
        <button key={index} type="button" onClick={() => onPlotClick(index)}>Plot {index}</button>
      ))}
    </div>
  ),
}))

function renderMiniGames() {
  return render(
    <MemoryRouter initialEntries={['/mini-games']}>
      <Routes>
        <Route path="/mini-games" element={<MiniGames />} />
        <Route path="/mini-games/leaderboard" element={<MiniGamesLeaderboard />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('dynamic mini-game catalog', () => {
  beforeEach(() => {
    auth.user = null
    auth.isGuest = true
    updateGameScoreMock.mockReset()
    updateGameScoreMock.mockResolvedValue(true)
    fetchUserProfileMock.mockReset()
    rpcMock.mockImplementation((name: string) => Promise.resolve(
      name === 'get_public_game_stats'
        ? { data: [{ total_players: 12, total_plays: 30, highest_score: 600 }], error: null }
        : name === 'get_public_game_rating_summary'
          ? { data: [{ game_key: 'pest-detective', rating_sum: 10, rating_count: 2 }], error: null }
          : name === 'record_game_rating'
            ? { data: null, error: null }
            : {
            data: [{ rank_number: 1, player_label: 'Hridoy Chandra Sarker', total_score: 1200, games_played: 4 }],
            error: null,
            },
    ))
  })

  it('shows live ratings without an available-games metric', async () => {
    renderMiniGames()

    await waitFor(() => {
      expect(screen.getByText('12')).toBeInTheDocument()
      expect(screen.getByText('600')).toBeInTheDocument()
    })
    expect(screen.getByText('11')).toBeInTheDocument()
    expect(screen.getByText('5.0 / 5')).toBeInTheDocument()
    expect(screen.queryByText('Available Games')).not.toBeInTheDocument()
  })

  it('does not show a fabricated average before anyone rates a game', async () => {
    rpcMock.mockImplementation((name: string) => Promise.resolve(
      name === 'get_public_game_stats'
        ? { data: [{ total_players: 0, total_plays: 0, highest_score: 0 }], error: null }
        : name === 'get_public_game_rating_summary'
          ? { data: [], error: null }
          : { data: [], error: null },
    ))

    renderMiniGames()

    expect(await screen.findByText('—')).toBeInTheDocument()
    expect(screen.queryByText(/No player ratings yet|Global player and score totals/)).not.toBeInTheDocument()
  })

  it('opens the dedicated leaderboard page from the stats card', async () => {
    renderMiniGames()

    fireEvent.click(screen.getByRole('link', { name: 'Open game leaderboard' }))

    expect(await screen.findByRole('heading', { name: 'Game Leaderboard' })).toBeInTheDocument()
    expect(await screen.findByText('Hridoy Chandra Sarker')).toBeInTheDocument()
  })

  it('saves a signed-in player rating and shows success feedback', async () => {
    auth.user = { id: 'user-123' }
    auth.isGuest = false
    renderMiniGames()

    await waitFor(() => expect(screen.getByText('12')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Pest Detective'))
    fireEvent.click(await screen.findByRole('button', { name: '5 out of 5 stars' }))

    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith('record_game_rating', {
        p_game_key: 'pest-detective',
        p_rating: 5,
      })
      expect(screen.getByText('Thanks — your rating has been saved.')).toBeInTheDocument()
    })
  })

  it('opens Pest Detective from its catalog entry', async () => {
    renderMiniGames()

    fireEvent.click(screen.getByText('Pest Detective'))
    fireEvent.click(screen.getByRole('button', { name: 'Play Game' }))

    expect(await screen.findByText('Inspect the clues, choose the most likely cause, and learn what to check next.')).toBeInTheDocument()
  })

  it('opens Weather Pattern Quiz from its catalog entry', async () => {
    renderMiniGames()

    fireEvent.click(screen.getByText('Weather Pattern Quiz'))
    fireEvent.click(screen.getByRole('button', { name: 'Play Game' }))

    expect(await screen.findByText('Read the sample forecast, choose a farm-ready response, and learn what the pattern can tell you.')).toBeInTheDocument()
  })

  it('records a completed Weather Pattern Quiz for a signed-in player', async () => {
    auth.user = { id: 'user-123' }
    auth.isGuest = false
    renderMiniGames()

    await waitFor(() => expect(screen.getByText('12')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Weather Pattern Quiz'))
    fireEvent.click(screen.getByRole('button', { name: 'Play Game' }))

    expect(await screen.findByText('Read the sample forecast, choose a farm-ready response, and learn what the pattern can tell you.')).toBeInTheDocument()
    for (const [index, question] of WEATHER_PATTERN_QUESTIONS.entries()) {
      fireEvent.click(screen.getByRole('button', { name: question.answer }))
      expect(await screen.findByText('Correct — good forecast reading!')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', {
        name: index === WEATHER_PATTERN_QUESTIONS.length - 1 ? 'Finish quiz' : 'Next question',
      }))
    }

    await waitFor(() => {
      expect(updateGameScoreMock).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000002', 600)
      expect(fetchUserProfileMock).toHaveBeenCalledWith('user-123')
    })
  }, 15000)

  it('launches Sustainable Farm Builder and records its completed score', async () => {
    auth.user = { id: 'user-123' }
    auth.isGuest = false
    renderMiniGames()

    fireEvent.click(screen.getByText('Sustainable Farm Builder'))
    fireEvent.click(screen.getByRole('button', { name: 'Play Game' }))

    expect(await screen.findByText('Build a balanced farm in 3D. Combine crops with stored rainwater and renewable energy for bonus points.')).toBeInTheDocument()
    for (let plot = 0; plot < 5; plot += 1) {
      fireEvent.click(screen.getByRole('button', { name: `Plot ${plot}` }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Finish farm' }))

    await waitFor(() => {
      expect(updateGameScoreMock).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000003', 600)
      expect(fetchUserProfileMock).toHaveBeenCalledWith('user-123')
    })
  }, 15000)
})
