import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUserProgress } from '@/hooks/useUserProgress'

const { fromMock, rpcMock, toastMock, user } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  rpcMock: vi.fn(),
  toastMock: vi.fn(),
  user: { id: 'farmer-1' },
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock, rpc: rpcMock },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user, isGuest: false }),
}))

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: toastMock }),
}))

describe('user game progress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fromMock.mockImplementation(() => {
      const query = {
        select: vi.fn(() => query),
        eq: vi.fn(() => Promise.resolve({ data: [], error: null })),
      }
      return query
    })
    rpcMock.mockResolvedValue({ data: null, error: null })
  })

  it('records a completed game through the atomic score RPC', async () => {
    const { result } = renderHook(() => useUserProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.updateGameScore('game-id', 600)).resolves.toBe(true)
    })

    expect(rpcMock).toHaveBeenCalledWith('record_game_score', {
      p_game_id: 'game-id',
      p_score: 600,
    })
    expect(fromMock).toHaveBeenCalledTimes(6)
  })

  it('reports database failures instead of silently recording a score', async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: 'Could not find the function public.record_game_score in the schema cache' },
    })
    const { result } = renderHook(() => useUserProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.updateGameScore('game-id', 600)).resolves.toBe(false)
    })

    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Unable to save game progress',
      description: 'Game progress is temporarily unavailable. Please try again later.',
      variant: 'destructive',
    }))
  })

  it('shows a user-friendly message when a game row is missing', async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: 'violates foreign key constraint "user_game_scores_game_id_fkey"' },
    })
    const { result } = renderHook(() => useUserProgress())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.updateGameScore('game-id', 600)).resolves.toBe(false)
    })

    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Unable to save game progress',
      description: 'Game progress is temporarily unavailable. Please try again later.',
      variant: 'destructive',
    }))
  })
})
