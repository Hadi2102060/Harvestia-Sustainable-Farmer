import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'

export interface CourseRatingSummary {
  average: number
  count: number
  sum: number
}

export interface CourseRatingResult {
  success: boolean
  message: string
}

export function isPersistentCourseId(courseId: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(courseId)
}

export function useCourseRatings() {
  const { user, isGuest } = useAuth()
  const [ratings, setRatings] = useState<Record<string, CourseRatingSummary>>({})
  const [myRatings, setMyRatings] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRatings = useCallback(async () => {
    try {
      const { data: summary, error: summaryError } = await supabase.rpc('get_public_course_rating_summary')
      if (summaryError) throw summaryError

      const nextRatings: Record<string, CourseRatingSummary> = {}
      for (const row of summary ?? []) {
        const sum = Number(row.rating_sum)
        const count = Number(row.rating_count)
        if (
          !row.course_id ||
          !Number.isSafeInteger(sum) ||
          !Number.isSafeInteger(count) ||
          count < 1 ||
          sum < count ||
          sum > count * 5
        ) {
          throw new Error('Invalid course rating summary')
        }
        nextRatings[row.course_id] = { sum, count, average: sum / count }
      }

      let nextMyRatings: Record<string, number> = {}
      if (user && !isGuest) {
        const { data, error: userRatingsError } = await supabase
          .from('user_course_ratings')
          .select('course_id,rating')
          .eq('user_id', user.id)
        if (userRatingsError) throw userRatingsError
        nextMyRatings = Object.fromEntries((data ?? []).map((row) => [row.course_id, row.rating]))
      }

      setRatings(nextRatings)
      setMyRatings(nextMyRatings)
      setError(null)
    } catch (fetchError) {
      console.error('Could not load course ratings:', fetchError)
      setError('Course ratings are temporarily unavailable.')
    } finally {
      setLoading(false)
    }
  }, [user, isGuest])

  useEffect(() => {
    void fetchRatings()
    const intervalId = window.setInterval(() => void fetchRatings(), 30_000)
    return () => window.clearInterval(intervalId)
  }, [fetchRatings])

  const rateCourse = useCallback(async (courseId: string, rating: number): Promise<CourseRatingResult> => {
    if (!user || isGuest) {
      return { success: false, message: 'Sign in to rate a course.' }
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { success: false, message: 'Choose a rating from 1 to 5.' }
    }
    if (!isPersistentCourseId(courseId)) {
      return { success: false, message: 'Ratings are unavailable for this course.' }
    }

    try {
      const { error: saveError } = await supabase.rpc('record_course_rating', {
        p_course_id: courseId,
        p_rating: rating,
      })
      if (saveError) throw saveError
      await fetchRatings()
      return { success: true, message: 'Your course rating was saved.' }
    } catch (saveError) {
      console.error('Could not save course rating:', saveError)
      return { success: false, message: 'Could not save your rating. Please try again later.' }
    }
  }, [user, isGuest, fetchRatings])

  return { ratings, myRatings, loading, error, rateCourse, refresh: fetchRatings }
}
