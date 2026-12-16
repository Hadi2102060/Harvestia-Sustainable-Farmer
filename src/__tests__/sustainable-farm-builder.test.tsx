import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SustainableFarmBuilderGame } from '@/components/SustainableFarmBuilderGame'
import { calculateSustainableFarmScore } from '@/lib/sustainableFarmBuilder'

vi.mock('@/components/SustainableFarmBuilderScene', () => ({
  SustainableFarmBuilderScene: ({ onPlotClick }: { onPlotClick: (plotIndex: number) => void }) => (
    <div>
      {Array.from({ length: 16 }, (_, index) => (
        <button key={index} type="button" onClick={() => onPlotClick(index)}>Plot {index}</button>
      ))}
    </div>
  ),
}))

describe('Sustainable Farm Builder', () => {
  it('awards eco-bonuses when sustainable structures work together', () => {
    expect(calculateSustainableFarmScore({
      0: 'crop-bed',
      1: 'rain-tank',
      2: 'solar-array',
      3: 'wind-turbine',
    })).toBe(490)
  })

  it('completes a five-structure farm and reports its score', () => {
    const onComplete = vi.fn()
    render(
      <SustainableFarmBuilderGame
        open
        onOpenChange={vi.fn()}
        bestScore={300}
        onComplete={onComplete}
      />,
    )

    for (let plot = 0; plot < 5; plot += 1) {
      fireEvent.click(screen.getByRole('button', { name: `Plot ${plot}` }))
    }

    expect(screen.getByText('600')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Finish farm' }))

    expect(onComplete).toHaveBeenCalledWith(600)
    expect(screen.getByText('Your farm is ready!')).toBeInTheDocument()
    expect(screen.getAllByText('600', { exact: true })).toHaveLength(2)
  })
})
