import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AnalyticsAdmin from '@/pages/admin/AnalyticsAdmin'

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}))

vi.mock('recharts', () => ({
  ResponsiveContainer: () => null,
  BarChart: () => null,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  CartesianGrid: () => null,
}))

const analytics = {
  total_users: 14,
  farmers: 8,
  students: 4,
  admins: 1,
  moderators: 1,
  courses: 6,
  quizzes: 5,
  quiz_attempts: 23,
  certificates: 3,
  forum_posts: 12,
  reminders: 7,
  visitors: 9,
  page_views: 31,
}

describe('admin analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.rpc.mockResolvedValue({ data: [analytics], error: null })
  })

  it('renders live values returned by the analytics RPC', async () => {
    render(<AnalyticsAdmin />)
    expect(await screen.findByText('14')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByText('31 recorded page views')).toBeInTheDocument()
    expect(mocks.rpc).toHaveBeenCalledWith('get_admin_analytics')
  })

  it('shows RPC failures instead of presenting default zero counts', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'function not found' } })
    render(<AnalyticsAdmin />)
    expect(await screen.findByText(/function not found/)).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  it('retries the analytics request when requested', async () => {
    mocks.rpc
      .mockResolvedValueOnce({ data: null, error: { message: 'temporary failure' } })
      .mockResolvedValueOnce({ data: [analytics], error: null })
    render(<AnalyticsAdmin />)
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('14')).toBeInTheDocument()
  })

  it('counts quiz attempts from the table used by the app', () => {
    const migration = readFileSync(resolve(process.cwd(), 'supabase/migrations/20261221000000_fix_admin_analytics_visitor_counts.sql'), 'utf8')
    expect(migration).toContain('(SELECT count(*) FROM public.user_quiz_results)')
    expect(migration).not.toContain('FROM public.quiz_attempts')
  })
})
