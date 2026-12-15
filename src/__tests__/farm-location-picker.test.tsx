import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FarmLocationPicker } from '@/components/FarmLocationPicker'
import { isValidFarmCoordinates } from '@/hooks/useGeolocationCoordinates'

describe('farm location selection', () => {
  it('accepts valid coordinates and saves them', () => {
    const onSave = vi.fn()
    render(<FarmLocationPicker coords={null} source={null} locating={false} onSave={onSave} />)

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '23.8103' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '90.4125' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save location' }))

    expect(onSave).toHaveBeenCalledWith({ lat: 23.8103, lon: 90.4125 })
  })

  it('rejects coordinates outside valid latitude and longitude ranges', () => {
    expect(isValidFarmCoordinates({ lat: 91, lon: 90 })).toBe(false)
    expect(isValidFarmCoordinates({ lat: 23, lon: 181 })).toBe(false)
  })

  it('does not save invalid manual coordinates', () => {
    const onSave = vi.fn()
    render(<FarmLocationPicker coords={null} source={null} locating={false} onSave={onSave} />)

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '91' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '90' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Save location' }).closest('form')!)

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a latitude')
  })
})
