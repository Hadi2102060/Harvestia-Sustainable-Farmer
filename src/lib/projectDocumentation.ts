export type DocumentationStatus = 'live' | 'static' | 'planned'

export interface DocumentationSection {
  id: string
  title: string
  body: string
  status: DocumentationStatus
}

export interface DocumentationTeamMember {
  id: string
  name: string
  role: string
  contribution: string
  link: string
  avatar_url: string
  email: string
  email_public_approved: boolean
}

export interface DocumentationChangelogEntry {
  id: string
  date: string
  title: string
  summary: string
}

export interface ProjectDocumentationContent {
  title: string
  tagline: string
  team_name?: string
  sections: DocumentationSection[]
  team: DocumentationTeamMember[]
  changelog: DocumentationChangelogEntry[]
}

export interface ProjectDocumentationRecord {
  published_content: ProjectDocumentationContent | null
  draft_content?: ProjectDocumentationContent | null
  is_published: boolean
  publish_at: string | null
  unpublish_at: string | null
  updated_at: string
}

export function isPublicationActive(
  isPublished: boolean,
  publishAt: string | null,
  unpublishAt: string | null,
  now = Date.now(),
): boolean {
  if (!isPublished) return false
  if (publishAt && Date.parse(publishAt) > now) return false
  if (unpublishAt && Date.parse(unpublishAt) <= now) return false
  return true
}

export function publicationState(record: Pick<ProjectDocumentationRecord, 'is_published' | 'publish_at' | 'unpublish_at'>, now = Date.now()) {
  if (!record.is_published) return 'draft' as const
  if (record.publish_at && Date.parse(record.publish_at) > now) return 'scheduled' as const
  if (record.unpublish_at && Date.parse(record.unpublish_at) <= now) return 'expired' as const
  return 'published' as const
}

export function emptyDocumentationContent(): ProjectDocumentationContent {
  return { title: 'Harvestia Documentation', tagline: '', team_name: '', sections: [], team: [], changelog: [] }
}

export function preparePublishedDocumentation(content: ProjectDocumentationContent): ProjectDocumentationContent {
  return {
    ...content,
    team: content.team.map((member) => ({
      ...member,
      email: member.email_public_approved ? member.email.trim() : '',
    })),
  }
}

export function hasEmailOutsideApprovedTeamFields(content: ProjectDocumentationContent): boolean {
  const copy = {
    ...content,
    team: content.team.map((member) => ({ ...member, email: '' })),
  }
  return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(JSON.stringify(copy))
}

export function parseDocumentationContent(value: unknown): ProjectDocumentationContent | null {
  if (!value || typeof value !== 'object') return null
  const content = value as Record<string, unknown>
  if (typeof content.title !== 'string' || typeof content.tagline !== 'string') return null
  if (!Array.isArray(content.sections) || !Array.isArray(content.team) || !Array.isArray(content.changelog)) return null
  const sections = content.sections.filter((item): item is DocumentationSection => {
    if (!item || typeof item !== 'object') return false
    const section = item as Record<string, unknown>
    return typeof section.id === 'string' && typeof section.title === 'string' && typeof section.body === 'string'
      && (section.status === 'live' || section.status === 'static' || section.status === 'planned')
  })
  const team = content.team.filter((item): item is DocumentationTeamMember => {
    if (!item || typeof item !== 'object') return false
    const member = item as Record<string, unknown>
    return typeof member.id === 'string' && typeof member.name === 'string' && typeof member.role === 'string'
      && typeof member.contribution === 'string' && typeof member.link === 'string'
      && (member.avatar_url === undefined || typeof member.avatar_url === 'string')
      && (member.email === undefined || typeof member.email === 'string')
      && (member.email_public_approved === undefined || typeof member.email_public_approved === 'boolean')
  })
  const changelog = content.changelog.filter((item): item is DocumentationChangelogEntry => {
    if (!item || typeof item !== 'object') return false
    const entry = item as Record<string, unknown>
    return typeof entry.id === 'string' && typeof entry.date === 'string' && typeof entry.title === 'string'
      && typeof entry.summary === 'string'
  })
  return {
    title: content.title,
    tagline: content.tagline,
    team_name: typeof content.team_name === 'string' ? content.team_name : '',
    sections,
    team: team.map((member) => ({
      avatar_url: '', email: '', email_public_approved: false, ...member,
    })),
    changelog,
  }
}
