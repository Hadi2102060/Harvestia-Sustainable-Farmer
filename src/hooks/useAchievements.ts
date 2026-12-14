import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from './useAuth'
import { useUserProgress } from './useUserProgress'

export interface Achievement {
  id: string
  name: string
  description?: string | null
  icon?: string | null
}

export interface UserAchievement {
  id: string
  achievement_id: string
  earned_at: string
}

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  { id: 'welcome_farmer', name: 'Welcome Farmer', description: 'Complete your first story chapter', icon: '🌱' },
  { id: 'first_steps', name: 'First Steps', description: 'Start or complete your first course', icon: '📘' },
  { id: 'course_graduate', name: 'Course Graduate', description: 'Earn your first certificate', icon: '🎓' },
  { id: 'story_master', name: 'Story Master', description: 'Complete all story chapters', icon: '🗺️' },
  { id: 'game_explorer', name: 'Game Explorer', description: 'Play a sustainability mini-game', icon: '🎮' },
  { id: 'knowledge_collector', name: 'Knowledge Collector', description: 'Earn 5 or more certificates', icon: '🏆' },
]

export const useAchievements = () => {
  const { user, isGuest } = useAuth()
  const [all, setAll] = useState<Achievement[]>([])
  const [userAch, setUserAch] = useState<UserAchievement[]>([])
  const [certCount, setCertCount] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [totalChapters, setTotalChapters] = useState<number | null>(null)

  // Live progress signals for dynamic derivation
  const { courseProgress, storyProgress, gameScores } = useUserProgress()

  const fetchAll = useCallback(async () => {
    if (!user || isGuest) {
      setAll(DEFAULT_ACHIEVEMENTS)
      setUserAch([])
      setCertCount(0)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [{ data: ach }, { data: uach }, { data: ucert }, { data: chapters } ] = await Promise.all([
        supabase.from('achievements').select('id, name, description, icon'),
        supabase.from('user_achievements').select('id, achievement_id, earned_at').eq('user_id', user.id),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (supabase as any).from('user_certificates').select('id').eq('user_id', user.id),
        supabase.from('story_chapters').select('id'),
      ])
      const dbAch = (ach as Achievement[]) || []
      setAll(dbAch.length > 0 ? dbAch : DEFAULT_ACHIEVEMENTS)
      setUserAch(uach || [])
      setCertCount((ucert as unknown[] | null)?.length || 0)
      setTotalChapters((chapters as unknown[] | null)?.length ?? null)
    } catch {
      setAll(DEFAULT_ACHIEVEMENTS)
    } finally {
      setLoading(false)
    }
  }, [user, isGuest])

  useEffect(() => { fetchAll() }, [fetchAll])

  const earnedIds = useMemo(() => {
    // Start with what the DB says is earned
    const set = new Set(userAch.map(a => a.achievement_id))

    // 1) Courses & certificates
    if (courseProgress.length > 0) {
      set.add('first_steps')
    }
    const anyCourseCompleted = courseProgress.some(cp => !!cp.completed)
    if (anyCourseCompleted || (certCount || 0) > 0) {
      set.add('first_certificate')
      set.add('first_steps')
      set.add('course_graduate')
    }

    // 2) Story progress
    const completedChapters = storyProgress.filter(sp => sp.completed || sp.status === 'completed').length
    if (completedChapters >= 1) {
      set.add('welcome_farmer')
    }
    if (typeof totalChapters === 'number' && totalChapters > 0 && completedChapters >= totalChapters) {
      set.add('story_master')
    }

    // 3) Mini-games played
    if (gameScores.length > 0) {
      set.add('game_explorer')
    }

    // 4) Knowledge collector — 5+ certificates earned
    if ((certCount || 0) >= 5) {
      set.add('knowledge_collector')
    }

    // Intersect with actual achievement ids to keep UI/count consistent
    const allIds = new Set(all.map(a => a.id))
    const filtered = new Set<string>()
    for (const id of set) {
      if (allIds.has(id)) filtered.add(id)
    }
    return filtered
  }, [userAch, courseProgress, storyProgress, gameScores, totalChapters, certCount, all])

  return { loading, all, userAch, earnedIds, certCount, refresh: fetchAll }
}
