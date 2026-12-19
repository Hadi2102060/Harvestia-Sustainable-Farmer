import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAchievements } from '@/hooks/useAchievements'

const { fromMock, progressMock, user } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  progressMock: vi.fn(),
  user: { id: 'farmer-1' },
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user, isGuest: false }),
}))

vi.mock('@/hooks/useUserProgress', () => ({
  useUserProgress: () => progressMock(),
}))

const achievementRows = [
  { id: 'welcome-id', name: 'Welcome Farmer', requirement_type: 'story_chapters', requirement_value: 1 },
  { id: 'course-id', name: 'Course Graduate', requirement_type: 'courses', requirement_value: 1 },
  { id: 'games-id', name: 'Game Master', requirement_type: 'games_played', requirement_value: 5 },
  { id: 'quiz-id', name: 'Quiz Champion', requirement_type: 'perfect_quiz', requirement_value: 1 },
  { id: 'data-id', name: 'Data Explorer', requirement_type: 'nasa_data_viewed', requirement_value: 1 },
  { id: 'eco-id', name: 'Eco Warrior', requirement_type: 'eco_course', requirement_value: 1 },
]

describe('achievement progress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    progressMock.mockReturnValue({
      courseProgress: [{ course_id: 'sustainable-course', completed: true }],
      storyProgress: [{ chapter_id: 'chapter-1', completed: true, status: 'completed' }],
      gameScores: Array.from({ length: 5 }, (_, index) => ({
        game_id: `game-${index}`,
        times_played: 1,
      })),
    })
    const tableRows: Record<string, unknown[]> = {
      achievements: achievementRows,
      user_achievements: [],
      certificates: [{ id: 'legacy-certificate-id' }],
      story_chapters: [{ id: 'chapter-1' }],
      courses: [{ id: 'sustainable-course', title: 'Sustainable Agriculture' }],
      user_quiz_results: [{ score: 10, total_questions: 10 }],
      user_nasa_data_views: [{ user_id: 'farmer-1' }],
    }
    const tableErrors: Record<string, { code: string }> = {
      user_certificates: { code: 'PGRST205' },
    }
    fromMock.mockImplementation((table: string) => {
      const builder = {
        select: vi.fn(() => builder),
        eq: vi.fn(() => builder),
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve({ data: tableRows[table] ?? [], error: tableErrors[table] ?? null }).then(resolve, reject),
      }
      return builder
    })
  })

  it('derives earned badges from progress even when database IDs are UUIDs', async () => {
    const { result } = renderHook(() => useAchievements())
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.earnedIds).toEqual(new Set(achievementRows.map((achievement) => achievement.id)))
    expect(result.current.certCount).toBe(1)
    expect(fromMock).toHaveBeenCalledWith('certificates')
  })

  it('keeps the game achievement locked until five different games have scores', async () => {
    progressMock.mockReturnValue({
      courseProgress: [],
      storyProgress: [],
      gameScores: [{ game_id: 'game-1', times_played: 20 }],
    })
    const { result } = renderHook(() => useAchievements())
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.earnedIds.has('games-id')).toBe(false)
  })
})
