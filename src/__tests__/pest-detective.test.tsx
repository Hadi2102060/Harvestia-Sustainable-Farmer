import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GameLauncher } from '@/components/GameLauncher'
import { PestDetectiveGame } from '@/components/PestDetectiveGame'
import { PEST_DETECTIVE_CASES } from '@/lib/pestDetective'

describe('Pest Detective', () => {
  it('shows diagnostic feedback after an incorrect answer', () => {
    render(<PestDetectiveGame open onOpenChange={vi.fn()} bestScore={0} onComplete={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Aphids' }))

    expect(screen.getByText('Not quite. The likely cause is Early blight.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next case' })).toBeEnabled()
  })

  it('lets players investigate all cases and reports the earned score', () => {
    const onComplete = vi.fn()
    render(<PestDetectiveGame open onOpenChange={vi.fn()} bestScore={300} onComplete={onComplete} />)

    PEST_DETECTIVE_CASES.forEach((investigation, index) => {
      fireEvent.click(screen.getByRole('button', { name: investigation.answer }))
      expect(screen.getByText(/Correct — good field observation!/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', {
        name: index === PEST_DETECTIVE_CASES.length - 1 ? 'Finish investigation' : 'Next case',
      }))
    })

    expect(onComplete).toHaveBeenCalledWith(600)
    expect(screen.getByText('You correctly identified 6 of 6 cases.')).toBeInTheDocument()
    expect(screen.getAllByText('600')).toHaveLength(2)
  })

  it('allows the playable game card to launch from the catalog dialog', () => {
    const onGameClick = vi.fn()
    const game = {
      id: 6,
      title: 'Pest Detective',
      description: 'Identify crop diseases and pests from visual clues and symptoms.',
      category: 'Educational',
      difficulty: 'Medium',
      duration: '7 min',
      highScore: 0,
      players: 1100,
      rating: 4.5,
      isUnityGame: false,
      isAvailable: true,
      gameId: 'pest-detective',
    }

    render(<GameLauncher game={game} onGameClick={onGameClick} />)
    fireEvent.click(screen.getByText('Pest Detective'))
    fireEvent.click(screen.getByRole('button', { name: 'Play Game' }))

    expect(onGameClick).toHaveBeenCalledWith(game)
  })
})
