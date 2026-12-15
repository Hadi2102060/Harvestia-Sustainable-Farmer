import { useCallback, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  explanation?: string | null
}

export interface QuizData {
  id: string
  title: string
  difficulty: string
  nasa_topic: string | null
  questions_count: number
  attempts_allowed: number
  questions: QuizQuestion[]
  attempts_left: number
}

export interface QuizResult {
  score: number
  total_questions: number
  percentage: number
  passed: boolean
}

export interface UserQuizResult {
  id: string
  user_id: string
  quiz_id: string
  score: number
  total_questions: number
  percentage: number
  completed_at: string
  quiz_title: string
  quiz_difficulty: string
}

function parseQuizResult(value: unknown): QuizResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const result = value as Record<string, unknown>
  if (typeof result.score !== 'number' ||
    typeof result.total_questions !== 'number' ||
    typeof result.percentage !== 'number' ||
    typeof result.passed !== 'boolean') {
    return null
  }
  return {
    score: result.score,
    total_questions: result.total_questions,
    percentage: result.percentage,
    passed: result.passed,
  }
}

export function useQuizExam() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  


  const getQuizWithQuestions = useCallback(async (quizId: string): Promise<QuizData | null> => {
    console.log('useQuizExam: Getting quiz with ID:', quizId)
    setLoading(true)
    try {
      // Get quiz from database
      const { data: quiz, error: quizError } = await supabase
        .from('quizzes')
        .select('id, title, difficulty, nasa_topic, questions_count')
        .eq('id', quizId)
        .single()

      console.log('useQuizExam: Database query result:', { quiz, quizError })

      if (quizError || !quiz) {
        console.error('useQuizExam: Quiz not found in database:', quizError)
        toast({ title: 'Error', description: 'Quiz not found', variant: 'destructive' })
        return null
      }

      const { data: questions, error: questionsError } = await supabase.rpc(
        'get_quiz_questions_secure',
        { quiz_id_param: quizId }
      )

      if (questionsError) {
        console.error('useQuizExam: Failed to load secure questions:', questionsError)
        toast({ title: 'Error', description: 'Failed to load questions', variant: 'destructive' })
        return null
      }

      if (!questions || questions.length === 0) {
        console.error('useQuizExam: No questions found for quiz:', quizId)
        toast({ title: 'Error', description: 'No questions found for this quiz', variant: 'destructive' })
        return null
      }

      // Process questions to ensure correct types
      const processedQuestions: QuizQuestion[] = questions.map(q => ({
        id: q.id,
        question: q.question,
        options: Array.isArray(q.options)
          ? q.options.filter((option): option is string => typeof option === 'string')
          : typeof q.options === 'string' ? [q.options] : [],
        explanation: q.explanation,
      }))

      // Get user's previous attempts if logged in
      let attempts_used = 0
      if (user && !user.is_anonymous) {
        const { data: results } = await supabase
          .from('user_quiz_results')
          .select('id')
          .eq('quiz_id', quizId)
          .eq('user_id', user.id)

        attempts_used = results?.length || 0
      }

      const attempts_allowed = 5 // Default attempts
      const attempts_left = Math.max(0, attempts_allowed - attempts_used)

      return {
        id: quiz.id,
        title: quiz.title,
        difficulty: quiz.difficulty,
        nasa_topic: quiz.nasa_topic,
        questions_count: quiz.questions_count,
        attempts_allowed,
        questions: processedQuestions,
        attempts_left
      }

    } catch (error) {
      console.error('Error loading quiz:', error)
      toast({ title: 'Error', description: 'Failed to load quiz', variant: 'destructive' })
      return null
    } finally {
      setLoading(false)
    }
  }, [user, toast])

  const submitQuizAnswers = useCallback(async (
    quizId: string, 
    answers: Record<string, string>
  ): Promise<QuizResult | null> => {
    if (!user || user.is_anonymous) {
      toast({ title: 'Error', description: 'Please log in to submit quiz', variant: 'destructive' })
      return null
    }

    setLoading(true)
    try {
      const { data, error } = await supabase.rpc('submit_quiz_results', {
        quiz_id_param: quizId,
        answers_param: answers,
      })
      if (error) throw error

      const result = parseQuizResult(data)
      if (!result) throw new Error('Quiz result response was invalid')

      let achievementEarned = ''
      if (result.percentage === 100) {
        achievementEarned = 'Perfect Score'
      } else if (result.percentage >= 90) {
        achievementEarned = 'Silver Quiz'
      } else if (result.percentage >= 80) {
        achievementEarned = 'Bronze Quiz'
      }

      if (achievementEarned) {
        toast({
          title: '🏆 Achievement Unlocked!',
          description: `You scored ${result.score}/${result.total_questions} (${result.percentage}%) and earned ${achievementEarned}!`,
        })
      } else {
        toast({
          title: 'Quiz Submitted!',
          description: `You scored ${result.score}/${result.total_questions} (${result.percentage}%)`,
          variant: result.passed ? 'default' : 'destructive'
        })
      }

      return result
    } catch (error) {
      console.error('Error submitting quiz:', error)
      toast({ title: 'Error', description: 'Failed to submit quiz', variant: 'destructive' })
      return null
    } finally {
      setLoading(false)
    }
  }, [user, toast])

  const getUserQuizResults = useCallback(async (): Promise<UserQuizResult[]> => {
    if (!user || user.is_anonymous) return []

    try {
      const { data, error } = await supabase
        .from('user_quiz_results')
        .select(`
          id,
          user_id,
          quiz_id,
          score,
          total_questions,
          completed_at,
          quizzes!inner(title, difficulty)
        `)
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false })

      if (error) {
        console.error('Error fetching results:', error)
        return []
      }

      return (data || []).map(result => ({
        ...result,
        percentage: Math.round((result.score / result.total_questions) * 100),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        quiz_title: (result.quizzes as any)?.title || 'Unknown Quiz',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        quiz_difficulty: (result.quizzes as any)?.difficulty || 'Unknown'
      }))

    } catch (error) {
      console.error('Error fetching quiz results:', error)
      return []
    }
  }, [user])

  return {
    loading,
    getQuizWithQuestions,
    submitQuizAnswers,
    getUserQuizResults
  }
}