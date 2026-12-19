import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from './useAuth'
import { useUserProgress } from './useUserProgress'

export interface Achievement {
  id: string
  name: string
  description?: string | null
  icon?: string | null
  requirement_type?: string | null
  requirement_value?: number | null
}

export interface UserAchievement {
  id: string
  achievement_id: string
  earned_at: string
}

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  { id: 'welcome_farmer', name: 'Welcome Farmer', description: 'Complete your first story chapter', icon: '🌱', requirement_type: 'story_chapters', requirement_value: 1 },
  { id: 'course_graduate', name: 'Course Graduate', description: 'Complete your first course', icon: '🎓', requirement_type: 'courses', requirement_value: 1 },
  { id: 'game_master', name: 'Game Master', description: 'Play five different mini-games', icon: '🎮', requirement_type: 'games_played', requirement_value: 5 },
  { id: 'quiz_champion', name: 'Quiz Champion', description: 'Get every question right in a quiz', icon: '🏆', requirement_type: 'perfect_quiz', requirement_value: 1 },
  { id: 'data_explorer', name: 'Data Explorer', description: 'View NASA agricultural data', icon: '🛰️', requirement_type: 'nasa_data_viewed', requirement_value: 1 },
  { id: 'eco_warrior', name: 'Eco Warrior', description: 'Complete a sustainability course', icon: '🌿', requirement_type: 'eco_course', requirement_value: 1 },
]

export const useAchievements = () => {
  const { user, isGuest } = useAuth()
  const [all, setAll] = useState<Achievement[]>([])
  const [userAch, setUserAch] = useState<UserAchievement[]>([])
  const [certCount, setCertCount] = useState<number>(0)
  const [perfectQuizCount, setPerfectQuizCount] = useState(0)
  const [dataViewCount, setDataViewCount] = useState(0)
  const [courseTitles, setCourseTitles] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [totalChapters, setTotalChapters] = useState<number | null>(null)

  // Live progress signals for dynamic derivation
  const { courseProgress, storyProgress, gameScores } = useUserProgress()

  const fetchAll = useCallback(async () => {
    if (!user || isGuest) {
      setAll(DEFAULT_ACHIEVEMENTS)
      setUserAch([])
      setCertCount(0)
      setPerfectQuizCount(0)
      setDataViewCount(0)
      setCourseTitles({})
      setError(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [
        { data: ach, error: achError },
        { data: uach, error: userAchievementError },
        { data: chapters, error: chapterError },
        { data: courses, error: courseError },
        { data: quizResults, error: quizError },
        { data: dataViews, error: dataViewError },
      ] = await Promise.all([
        supabase.from('achievements').select('id, name, description, icon, requirement_type, requirement_value'),
        supabase.from('user_achievements').select('id, achievement_id, earned_at').eq('user_id', user.id),
        supabase.from('story_chapters').select('id'),
        supabase.from('courses').select('id, title'),
        supabase.from('user_quiz_results').select('score, total_questions').eq('user_id', user.id),
        supabase.from('user_nasa_data_views').select('user_id').eq('user_id', user.id),
      ])
      // Older projects keep issued certificates directly in certificates.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let certificateResult = await (supabase as any).from('user_certificates').select('id').eq('user_id', user.id)
      if (certificateResult.error?.code === 'PGRST205') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        certificateResult = await (supabase as any).from('certificates').select('id').eq('user_id', user.id)
      }
      const queryError = achError || userAchievementError || certificateResult.error || chapterError || courseError || quizError || dataViewError
      if (queryError) throw queryError
      const dbAch = (ach as Achievement[]) || []
      setAll(dbAch.length > 0 ? dbAch : DEFAULT_ACHIEVEMENTS)
      setUserAch(uach || [])
      setCertCount(certificateResult.data?.length || 0)
      setTotalChapters((chapters as unknown[] | null)?.length ?? null)
      setCourseTitles(Object.fromEntries((courses || []).map((course) => [course.id, course.title || ''])))
      setPerfectQuizCount((quizResults || []).filter((result) =>
        result.total_questions > 0 && result.score === result.total_questions
      ).length)
      setDataViewCount(dataViews?.length || 0)
    } catch {
      setAll(DEFAULT_ACHIEVEMENTS)
      setUserAch([])
      setCertCount(0)
      setPerfectQuizCount(0)
      setDataViewCount(0)
      setCourseTitles({})
      setTotalChapters(null)
      setError('Could not load achievement progress.')
    } finally {
      setLoading(false)
    }
  }, [user, isGuest])

  useEffect(() => { fetchAll() }, [fetchAll])

  const earnedIds = useMemo(() => {
    // Start with what the DB says is earned
    const set = new Set(userAch.map(a => a.achievement_id))

    const completedCourses = courseProgress.filter((course) => !!course.completed)
    const completedChapters = storyProgress.filter(sp => sp.completed || sp.status === 'completed').length
    const distinctGamesPlayed = new Set(
      gameScores.filter((game) => (game.times_played ?? 0) > 0).map((game) => game.game_id)
    ).size
    const completedEcoCourses = completedCourses.filter((course) =>
      (courseTitles[course.course_id] || '').toLowerCase().includes('sustain')
    ).length

    for (const achievement of all) {
      const requirementType = (achievement.requirement_type || '').toLowerCase()
      const requirement = Math.max(1, achievement.requirement_value ?? 1)
      const progressByType: Record<string, number> = {
        story_chapters: completedChapters,
        courses: completedCourses.length,
        games_played: distinctGamesPlayed,
        perfect_quiz: perfectQuizCount,
        nasa_data_viewed: dataViewCount,
        eco_course: completedEcoCourses,
        first_steps: courseProgress.length > 0 ? 1 : 0,
        course_graduate: completedCourses.length > 0 || certCount > 0 ? 1 : 0,
        story_master: totalChapters && completedChapters >= totalChapters ? 1 : 0,
        game_explorer: distinctGamesPlayed > 0 ? 1 : 0,
        knowledge_collector: certCount,
      }
      if ((progressByType[requirementType] ?? 0) >= requirement) {
        set.add(achievement.id)
      }
    }
    return set
  }, [userAch, courseProgress, storyProgress, gameScores, totalChapters, certCount, all, perfectQuizCount, dataViewCount, courseTitles])

  return { loading, error, all, userAch, earnedIds, certCount, refresh: fetchAll }
}
