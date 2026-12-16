import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WeatherPatternQuiz } from '@/components/WeatherPatternQuiz'
import { WEATHER_PATTERN_QUESTIONS } from '@/lib/weatherPatternQuiz'

describe('Weather Pattern Quiz', () => {
  it('shows feedback after an answer and reports the completed score', () => {
    const onComplete = vi.fn()
    render(<WeatherPatternQuiz open onOpenChange={vi.fn()} bestScore={400} onComplete={onComplete} />)

    fireEvent.click(screen.getByRole('button', { name: WEATHER_PATTERN_QUESTIONS[0].answer }))

    expect(screen.getByText('Correct — good forecast reading!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next question' })).toBeEnabled()

    WEATHER_PATTERN_QUESTIONS.forEach((question, index) => {
      if (index > 0) {
        fireEvent.click(screen.getByRole('button', { name: question.answer }))
      }
      fireEvent.click(screen.getByRole('button', {
        name: index === WEATHER_PATTERN_QUESTIONS.length - 1 ? 'Finish quiz' : 'Next question',
      }))
    })

    expect(onComplete).toHaveBeenCalledWith(600)
    expect(screen.getByText('You answered 6 of 6 questions correctly.')).toBeInTheDocument()
  })

  it('does not award points for an incorrect response', () => {
    render(<WeatherPatternQuiz open onOpenChange={vi.fn()} bestScore={0} onComplete={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Apply extra fertilizer before the rain' }))

    expect(screen.getByText(/Not quite\. The best response is:/)).toBeInTheDocument()
    expect(screen.getByText('0 points')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next question' })).toBeEnabled()
  })
})
