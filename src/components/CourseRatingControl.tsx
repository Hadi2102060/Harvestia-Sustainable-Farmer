import { useState } from 'react'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { isPersistentCourseId, type CourseRatingResult, type CourseRatingSummary } from '@/hooks/useCourseRatings'

interface CourseRatingControlProps {
  courseId: string
  title: string
  summary?: CourseRatingSummary
  myRating?: number
  canRate: boolean
  unavailable?: boolean
  onRate: (courseId: string, rating: number) => Promise<CourseRatingResult>
  compact?: boolean
}

export function CourseRatingControl({
  courseId,
  title,
  summary,
  myRating,
  canRate,
  unavailable = false,
  onRate,
  compact = false,
}: CourseRatingControlProps) {
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<CourseRatingResult | null>(null)

  const submitRating = async (rating: number) => {
    setSaving(true)
    setFeedback(null)
    try {
      setFeedback(await onRate(courseId, rating))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={cn('space-y-1', compact && 'text-xs')}>
      <div className="flex items-center gap-1.5">
        <Star className="h-4 w-4 fill-current text-amber-500" />
        <span className="font-medium">
          {summary ? `${summary.average.toFixed(1)} / 5` : unavailable ? 'Rating unavailable' : 'No ratings yet'}
        </span>
        {summary && <span className="text-muted-foreground">({summary.count})</span>}
      </div>
      {canRate && !unavailable && isPersistentCourseId(courseId) ? (
        <div className="flex items-center gap-0.5" role="group" aria-label={`Rate ${title}`}>
          {[1, 2, 3, 4, 5].map((rating) => (
            <Button
              key={rating}
              type="button"
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              aria-label={`${rating} out of 5 stars`}
              disabled={saving}
              onClick={() => void submitRating(rating)}
            >
              <Star className={cn(
                'h-4 w-4',
                myRating !== undefined && rating <= myRating && 'fill-current text-amber-500',
              )} />
            </Button>
          ))}
          {myRating !== undefined && <span className="ml-1 text-muted-foreground">Your rating: {myRating}/5</span>}
        </div>
      ) : canRate && unavailable ? (
        <p className="text-xs text-muted-foreground">Rating is temporarily unavailable.</p>
      ) : canRate ? (
        <p className="text-xs text-muted-foreground">Rating is not available for this course yet.</p>
      ) : (
        <p className="text-xs text-muted-foreground">Sign in to rate this course.</p>
      )}
      {feedback && (
        <p role={feedback.success ? 'status' : 'alert'} className={cn(
          'text-xs',
          feedback.success ? 'text-emerald-700' : 'text-destructive',
        )}>
          {feedback.message}
        </p>
      )}
    </div>
  )
}
