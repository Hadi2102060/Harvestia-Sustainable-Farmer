import React from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Docs from '@/pages/Docs'
import DocumentationAdmin from '@/pages/admin/DocumentationAdmin'
import { AdminLayout } from '@/components/AdminLayout'
import { hasEmailOutsideApprovedTeamFields, isPublicationActive, preparePublishedDocumentation, publicationState, type ProjectDocumentationContent } from '@/lib/projectDocumentation'

const mocks = vi.hoisted(() => ({
  adminAllowed: true,
  portalRole: 'admin' as string | null,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  publicRow: null as any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  draftRow: null as any,
  toast: vi.fn(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: {} as any,
}))

function queryFor(table: string) {
  let operation = 'select'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let values: Record<string, any> = {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query: any = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => {
      if (table === 'project_documentation_drafts') return { data: mocks.draftRow, error: null }
      const row = mocks.publicRow
      const visible = row && (mocks.adminAllowed || isPublicationActive(row.is_published, row.publish_at, row.unpublish_at))
      return { data: visible ? row : null, error: null }
    },
    single: async () => {
      const now = new Date().toISOString()
      if (table === 'project_documentation_drafts') {
        mocks.draftRow = { ...mocks.draftRow, ...values, updated_at: now }
        return { data: mocks.draftRow, error: null }
      }
      if (operation === 'upsert') mocks.publicRow = { ...mocks.publicRow, ...values, updated_at: now }
      if (operation === 'update') mocks.publicRow = { ...mocks.publicRow, ...values, updated_at: now }
      return { data: mocks.publicRow, error: null }
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    upsert: (next: Record<string, any>) => { operation = 'upsert'; values = next; return query },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    update: (next: Record<string, any>) => { operation = 'update'; values = next; return query },
  }
  return query
}

mocks.supabase.from = (table: string) => queryFor(table)
mocks.supabase.rpc = async (functionName: string) => functionName === 'get_admin_portal_role'
  ? ({ data: mocks.portalRole, error: null })
  : ({ data: mocks.adminAllowed, error: null })
mocks.supabase.channel = () => {
  const channel = { on: () => channel, subscribe: () => channel }
  return channel
}
mocks.supabase.removeChannel = async () => undefined

vi.mock('@/integrations/supabase/client', () => ({ supabase: mocks.supabase }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'admin-1', email: 'admin@example.test' }, profile: null, loading: false, isGuest: false }) }))
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }))

const sampleContent: ProjectDocumentationContent = {
  title: 'Harvestia Test Docs',
  tagline: 'Verified project documentation',
  sections: [{ id: 'overview', title: 'Project overview', status: 'static', body: 'Current implementation and accurate **project details**.' }],
  team: [],
  changelog: [],
}

function seedRows() {
  mocks.publicRow = {
    id: 'harvestia', published_content: sampleContent, is_published: true,
    publish_at: null, unpublish_at: null, updated_at: new Date().toISOString(),
  }
  mocks.draftRow = {
    id: 'harvestia', draft_content: sampleContent, publish_at: null,
    unpublish_at: null, updated_at: new Date().toISOString(),
  }
}

function renderAdmin(initialEntry = '/admin/docs') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<div>Main site</div>} />
        <Route path="/auth" element={<div>Sign in</div>} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<div>Admin dashboard</div>} />
          <Route path="docs" element={<DocumentationAdmin />} />
          <Route path="users" element={<div>User management private</div>} />
          <Route path="profile" element={<div>Admin profile private</div>} />
          <Route path="health" element={<div>System health private</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('project documentation module', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.adminAllowed = true
    mocks.portalRole = 'admin'
    seedRows()
  })

  it('only considers published documentation active inside its optional schedule', () => {
    const now = Date.parse('2026-12-15T12:00:00Z')
    expect(isPublicationActive(false, null, null, now)).toBe(false)
    expect(isPublicationActive(true, '2026-12-15T13:00:00Z', null, now)).toBe(false)
    expect(isPublicationActive(true, '2026-12-15T11:00:00Z', '2026-12-15T13:00:00Z', now)).toBe(true)
    expect(isPublicationActive(true, null, '2026-12-15T12:00:00Z', now)).toBe(false)
    expect(publicationState({ is_published: true, publish_at: '2026-12-15T13:00:00Z', unpublish_at: null }, now)).toBe('scheduled')
  })

  it('keeps contributor emails private unless public-display approval is explicit', () => {
    const privateContent = { ...sampleContent, team: [{ id: 'p1', name: 'Contributor', role: 'Developer', contribution: 'Builds features', link: '', avatar_url: '', email: 'person@example.com', email_public_approved: false }] }
    const unpublishedEmail = preparePublishedDocumentation(privateContent)
    expect(unpublishedEmail.team[0].email).toBe('')
    expect(hasEmailOutsideApprovedTeamFields(unpublishedEmail)).toBe(false)

    const approved = preparePublishedDocumentation({ ...privateContent, team: [{ ...privateContent.team[0], email_public_approved: true }] })
    expect(approved.team[0].email).toBe('person@example.com')
    expect(hasEmailOutsideApprovedTeamFields(approved)).toBe(false)
    expect(hasEmailOutsideApprovedTeamFields({ ...sampleContent, sections: [{ ...sampleContent.sections[0], body: 'Contact person@example.com' }] })).toBe(true)
  })

  it('defines database policies for scheduled public reads and role-gated documentation management', () => {
    const migration = readFileSync(resolve(process.cwd(), 'supabase/migrations/20261216040000_project_documentation.sql'), 'utf8')
    const roleMigration = readFileSync(resolve(process.cwd(), 'supabase/migrations/20261218010000_moderator_admin_portal.sql'), 'utf8')
    expect(migration).toContain('Public can read published project documentation')
    expect(migration).toContain('publish_at <= now()')
    expect(migration).toContain('unpublish_at > now()')
    expect(migration).toContain('Admins can manage project documentation drafts')
    expect(migration).toContain('WITH CHECK (public.is_admin())')
    expect(roleMigration).toContain('CREATE OR REPLACE FUNCTION public.is_admin_or_moderator()')
    expect(roleMigration).toContain('Management portal can manage project documentation drafts')
    expect(roleMigration).toContain('WITH CHECK (public.is_admin_or_moderator())')
    expect(migration).toContain('REVOKE ALL ON public.project_documentation_drafts FROM PUBLIC, anon')
    expect(migration).toContain("'2027-06-10 00:00:00+06'::timestamptz")
    expect(migration).toContain("'2027-06-14 23:59:00+06'::timestamptz")
    expect(migration).toContain("'docs-team-images'")
  })

  it('renders published documentation for a public visitor', async () => {
    render(<MemoryRouter><Docs /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Harvestia Test Docs' })).toBeInTheDocument()
    expect(screen.getByText(/Current implementation and accurate/)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Documentation sections' })).toBeInTheDocument()
  })

  it('shows no documentation when the public row is outside its publication window', async () => {
    mocks.publicRow.is_published = false
    render(<MemoryRouter><Docs /></MemoryRouter>)
    expect(await screen.findByText(/Documentation is not currently published/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Harvestia Test Docs' })).not.toBeInTheDocument()
  })

  it('keeps documentation editing behind the portal role check', async () => {
    mocks.portalRole = null
    renderAdmin()
    expect(await screen.findByText('Main site')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Documentation Manager' })).not.toBeInTheDocument()
  })

  it('allows moderators into the portal while hiding administrator-only navigation', async () => {
    mocks.portalRole = 'moderator'
    renderAdmin()
    expect(await screen.findByRole('heading', { name: 'Documentation Manager' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'System Health' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Users & Moderators' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin Profile' })).not.toBeInTheDocument()
  })

  it('keeps all administrator-only navigation and routes available to admins', async () => {
    renderAdmin('/admin/profile')
    expect(await screen.findByText('Admin profile private')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'System Health' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users & Moderators' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Admin Profile' })).toBeInTheDocument()
  })

  it.each([
    ['/admin/users', 'User management private'],
    ['/admin/profile', 'Admin profile private'],
    ['/admin/health', 'System health private'],
  ])('redirects moderators from restricted route %s', async (path, restrictedContent) => {
    mocks.portalRole = 'moderator'
    renderAdmin(path)
    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument()
    expect(screen.queryByText(restrictedContent)).not.toBeInTheDocument()
  })

  it('saves drafts privately and publishes content with a schedule', async () => {
    renderAdmin()
    expect(await screen.findByRole('heading', { name: 'Documentation Manager' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Section content (Markdown)'), { target: { value: 'Updated but still a draft' } })
    fireEvent.click(screen.getByRole('button', { name: /Save draft/ }))
    await waitFor(() => expect(mocks.draftRow.draft_content.sections[0].body).toBe('Updated but still a draft'))
    expect(mocks.publicRow.published_content.tagline).toBe('Verified project documentation')

    fireEvent.change(screen.getByLabelText('Publish from (optional)'), { target: { value: '2026-12-20T09:00' } })
    fireEvent.click(screen.getByRole('button', { name: /Publish/ }))
    await waitFor(() => expect(mocks.publicRow.published_content.sections[0].body).toBe('Updated but still a draft'))
    expect(mocks.publicRow.is_published).toBe(true)
    expect(publicationState(mocks.publicRow, Date.parse('2026-12-15T12:00:00Z'))).toBe('scheduled')

    fireEvent.click(screen.getByRole('button', { name: /Unpublish/ }))
    await waitFor(() => expect(mocks.publicRow.is_published).toBe(false))
    expect(publicationState(mocks.publicRow)).toBe('draft')
  })
})
