import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Eye, FilePlus2, Loader2, Plus, Save, Send, Trash2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { emptyDocumentationContent, hasEmailOutsideApprovedTeamFields, parseDocumentationContent, preparePublishedDocumentation, publicationState, type DocumentationChangelogEntry, type DocumentationSection, type DocumentationTeamMember, type ProjectDocumentationContent, type ProjectDocumentationRecord } from '@/lib/projectDocumentation'

type RawDocumentationRow = ProjectDocumentationRecord & {
  id: string
  draft_updated_at: string
  draft_publish_at: string | null
  draft_unpublish_at: string | null
}

function toLocalDateTime(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function fromLocalDateTime(value: string) {
  return value ? new Date(value).toISOString() : null
}

async function makeTeamAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose an image smaller than 10 MB.')
  }
  const bitmap = await createImageBitmap(file)
  const size = 512
  const cropSize = Math.min(bitmap.width, bitmap.height)
  const sourceX = (bitmap.width - cropSize) / 2
  const sourceY = (bitmap.height - cropSize) / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not resize this image in the browser.')
  context.drawImage(bitmap, sourceX, sourceY, cropSize, cropSize, 0, 0, size, size)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84))
  if (!blob) throw new Error('Could not encode the profile image.')
  return blob
}

const makeId = () => crypto.randomUUID()

export default function DocumentationAdmin() {
  const { toast } = useToast()
  const [row, setRow] = useState<RawDocumentationRow | null>(null)
  const [content, setContent] = useState<ProjectDocumentationContent>(emptyDocumentationContent())
  const [selectedSection, setSelectedSection] = useState('')
  const [previewSection, setPreviewSection] = useState<string | null>(null)
  const [draggedSection, setDraggedSection] = useState<string | null>(null)
  const [publishAt, setPublishAt] = useState('')
  const [unpublishAt, setUnpublishAt] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingTeamId, setUploadingTeamId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastSaved, setLastSaved] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabase as any
    void Promise.all([
      db.from('project_documentation').select('id,published_content,is_published,publish_at,unpublish_at,updated_at').eq('id', 'harvestia').maybeSingle(),
      db.from('project_documentation_drafts').select('id,draft_content,publish_at,unpublish_at,updated_at').eq('id', 'harvestia').maybeSingle(),
    ]).then(([publishedResult, draftResult]) => {
        if (!active) return
        if (publishedResult.error || draftResult.error) setError(publishedResult.error?.message ?? draftResult.error?.message)
        else if (publishedResult.data) {
          const published = publishedResult.data as ProjectDocumentationRecord & { id: string }
          const draft = draftResult.data as { draft_content: unknown; publish_at: string | null; unpublish_at: string | null; updated_at: string } | null
          const combined: RawDocumentationRow = {
            ...published,
            draft_content: draft?.draft_content ?? published.published_content,
            draft_publish_at: draft?.publish_at ?? published.publish_at,
            draft_unpublish_at: draft?.unpublish_at ?? published.unpublish_at,
            draft_updated_at: draft?.updated_at ?? published.updated_at,
            updated_at: published.updated_at,
          }
          setRow(combined)
          const parsed = parseDocumentationContent(combined.draft_content)
          if (parsed) {
            setContent(parsed)
            setSelectedSection(parsed.sections[0]?.id ?? '')
          } else setError('The saved draft has an invalid content structure.')
          setPublishAt(toLocalDateTime(combined.draft_publish_at))
          setUnpublishAt(toLocalDateTime(combined.draft_unpublish_at))
        } else {
          setError('The documentation row is missing. Apply the project documentation migration, then reload this page.')
        }
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load documentation.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const state = row ? publicationState(row) : 'draft'
  const activeSection = content.sections.find((section) => section.id === selectedSection)
  const changed = useMemo(() => {
    if (!row) return false
    return JSON.stringify(content) !== JSON.stringify(parseDocumentationContent(row.draft_content))
      || publishAt !== toLocalDateTime(row.draft_publish_at)
      || unpublishAt !== toLocalDateTime(row.draft_unpublish_at)
  }, [content, row, publishAt, unpublishAt])

  const updateSection = (id: string, changes: Partial<DocumentationSection>) => {
    setContent((previous) => ({ ...previous, sections: previous.sections.map((section) => section.id === id ? { ...section, ...changes } : section) }))
  }

  const addSection = () => {
    const section: DocumentationSection = { id: `section-${makeId().slice(0, 8)}`, title: 'New section', status: 'static', body: '' }
    setContent((previous) => ({ ...previous, sections: [...previous.sections, section] }))
    setSelectedSection(section.id)
  }

  const removeSection = (id: string) => {
    const next = content.sections.filter((section) => section.id !== id)
    setContent((previous) => ({ ...previous, sections: next }))
    setSelectedSection(next[0]?.id ?? '')
  }

  const moveSection = (id: string, direction: -1 | 1) => {
    setContent((previous) => {
      const index = previous.sections.findIndex((section) => section.id === id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= previous.sections.length) return previous
      const sections = [...previous.sections]
      ;[sections[index], sections[target]] = [sections[target], sections[index]]
      return { ...previous, sections }
    })
  }

  const moveSectionBefore = (sourceId: string, targetId: string) => {
    setContent((previous) => {
      const sections = [...previous.sections]
      const sourceIndex = sections.findIndex((section) => section.id === sourceId)
      const targetIndex = sections.findIndex((section) => section.id === targetId)
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return previous
      const [source] = sections.splice(sourceIndex, 1)
      const adjustedTargetIndex = sections.findIndex((section) => section.id === targetId)
      sections.splice(adjustedTargetIndex, 0, source)
      return { ...previous, sections }
    })
  }

  const updateTeamMember = (id: string, changes: Partial<DocumentationTeamMember>) => {
    setContent((previous) => ({ ...previous, team: previous.team.map((member) => member.id === id ? { ...member, ...changes } : member) }))
  }

  const updateChangelogEntry = (id: string, changes: Partial<DocumentationChangelogEntry>) => {
    setContent((previous) => ({ ...previous, changelog: previous.changelog.map((entry) => entry.id === id ? { ...entry, ...changes } : entry) }))
  }

  const uploadTeamImage = async (memberId: string, file?: File) => {
    if (!file) return
    setUploadingTeamId(memberId)
    try {
      const image = await makeTeamAvatar(file)
      const path = `${crypto.randomUUID()}.jpg`
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const storage = (supabase as any).storage.from('docs-team-images')
      const { error: uploadError } = await storage.upload(path, image, { contentType: 'image/jpeg', upsert: false })
      if (uploadError) throw uploadError
      const { data } = storage.getPublicUrl(path)
      updateTeamMember(memberId, { avatar_url: data.publicUrl })
      toast({ title: 'Profile image uploaded', description: 'Image resized to a square 512 × 512 JPEG.' })
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not upload this profile image.'
      toast({ title: 'Image upload failed', description: message, variant: 'destructive' })
    } finally { setUploadingTeamId(null) }
  }

  const persist = async (publish: boolean) => {
    if (publishAt && unpublishAt && new Date(publishAt).getTime() >= new Date(unpublishAt).getTime()) {
      toast({ title: 'Check publication dates', description: 'The unpublish time must be later than the publish time.', variant: 'destructive' })
      return
    }
    setSaving(true)
    setError(null)
    const publishedContent = preparePublishedDocumentation(content)
    if (publish && hasEmailOutsideApprovedTeamFields(publishedContent)) {
      toast({ title: 'Remove email addresses from public copy', description: 'Team emails can only be published through the explicit approval control.', variant: 'destructive' })
      setSaving(false)
      return
    }
    const draftPatch = {
      draft_content: content,
      publish_at: fromLocalDateTime(publishAt),
      unpublish_at: fromLocalDateTime(unpublishAt),
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = supabase as any
      const draftResult = await db.from('project_documentation_drafts').upsert({ id: 'harvestia', ...draftPatch }).select('*').single()
      if (draftResult.error) throw draftResult.error
      let published = row!
      if (publish) {
        const publishedResult = await db.from('project_documentation').upsert({
          id: 'harvestia', published_content: publishedContent, is_published: true,
          publish_at: draftPatch.publish_at, unpublish_at: draftPatch.unpublish_at,
        }).select('*').single()
        if (publishedResult.error) throw publishedResult.error
        published = publishedResult.data as ProjectDocumentationRecord & { id: string }
      }
      const saved: RawDocumentationRow = {
        ...published,
        draft_content: content,
        draft_publish_at: draftPatch.publish_at,
        draft_unpublish_at: draftPatch.unpublish_at,
        draft_updated_at: draftResult.data.updated_at,
      }
      setRow(saved)
      setLastSaved(new Date(draftResult.data.updated_at).toLocaleString())
      toast({ title: publish ? 'Documentation published' : 'Draft saved', description: publish ? 'The published page now uses this content, subject to its schedule.' : 'Public documentation remains unchanged until you publish.' })
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not save documentation.'
      setError(message)
      toast({ title: 'Could not save documentation', description: message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const unpublish = async () => {
    setSaving(true)
    setError(null)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error: updateError } = await (supabase as any).from('project_documentation')
        .update({ is_published: false }).eq('id', 'harvestia').select('*').single()
      if (updateError) throw updateError
      setRow((previous) => previous ? { ...previous, ...(data as ProjectDocumentationRecord), is_published: false } : previous)
      toast({ title: 'Documentation unpublished', description: 'The public page is now hidden.' })
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not unpublish documentation.'
      setError(message)
      toast({ title: 'Could not unpublish', description: message, variant: 'destructive' })
    } finally { setSaving(false) }
  }

  if (loading) return <div className="flex min-h-64 items-center justify-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading documentation editor…</div>
  if (error && !row) return <Alert variant="destructive"><AlertTitle>Documentation editor unavailable</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><FilePlus2 className="h-5 w-5" /></div><div><h2 className="text-2xl font-bold tracking-tight">Documentation Manager</h2><p className="text-sm text-muted-foreground">Edit the public project docs, team profiles, and release notes.</p></div></div></div>
        <div className="flex flex-wrap items-center gap-2"><Badge variant={state === 'published' ? 'default' : 'secondary'} className="capitalize">{state}</Badge><Button asChild variant="outline"><a href="/docs" target="_blank" rel="noreferrer">Preview public page <ExternalLink className="ml-2 h-4 w-4" /></a></Button></div>
      </div>

      {error && <Alert variant="destructive"><AlertTitle>Save error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

      <Card>
        <CardHeader><CardTitle>Publication schedule</CardTitle><CardDescription>Set optional start and end times. Times use your browser's local timezone and are stored in UTC.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="docs-publish-at">Publish from (optional)</Label><Input id="docs-publish-at" type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="docs-unpublish-at">Unpublish at (optional)</Label><Input id="docs-unpublish-at" type="datetime-local" value={unpublishAt} onChange={(event) => setUnpublishAt(event.target.value)} /></div>
          <p className="text-sm text-muted-foreground md:col-span-2">{state === 'scheduled' ? `Scheduled to publish ${row?.publish_at ? new Date(row.publish_at).toLocaleString() : ''}.` : state === 'expired' ? 'The publication window has ended.' : state === 'published' ? 'The public page is visible within the selected schedule.' : 'Currently hidden from public visitors.'}</p>
        </CardContent>
      </Card>

      <Tabs defaultValue="sections" className="space-y-5">
        <TabsList className="h-auto flex-wrap justify-start"><TabsTrigger value="sections">Sections</TabsTrigger><TabsTrigger value="team">Team</TabsTrigger><TabsTrigger value="changelog">Changelog</TabsTrigger><TabsTrigger value="settings">Page settings</TabsTrigger></TabsList>
        <TabsContent value="sections" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>Documentation sections</CardTitle><CardDescription>Markdown is supported. Raw HTML is sanitized on the public page.</CardDescription></div><Button onClick={addSection} variant="outline"><Plus className="mr-2 h-4 w-4" />Add section</Button></CardHeader>
            <CardContent className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
              <div className="space-y-2">
                {content.sections.map((section) => <button type="button" key={section.id} draggable onDragStart={() => setDraggedSection(section.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedSection) moveSectionBefore(draggedSection, section.id); setDraggedSection(null) }} onDragEnd={() => setDraggedSection(null)} onClick={() => setSelectedSection(section.id)} className={`w-full cursor-grab rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${selectedSection === section.id ? 'border-primary bg-primary/5 font-medium' : 'hover:bg-muted'}`} title="Drag to reorder">{section.title}</button>)}
                {!content.sections.length && <p className="text-sm text-muted-foreground">No sections yet. Add a section to start.</p>}
              </div>
              {activeSection && <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                  <div className="space-y-2"><Label htmlFor="section-title">Section title</Label><Input id="section-title" value={activeSection.title} onChange={(event) => updateSection(activeSection.id, { title: event.target.value })} /></div>
                  <div className="space-y-2"><Label>Content label</Label><Select value={activeSection.status} onValueChange={(value: DocumentationSection['status']) => updateSection(activeSection.id, { status: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="static">Documentation</SelectItem><SelectItem value="live">Live integration</SelectItem><SelectItem value="planned">Planned</SelectItem></SelectContent></Select></div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="section-body">Section content (Markdown)</Label><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => moveSection(activeSection.id, -1)} disabled={content.sections[0]?.id === activeSection.id} aria-label="Move section up"><ArrowUp className="h-4 w-4" /></Button><Button size="sm" variant="outline" onClick={() => moveSection(activeSection.id, 1)} disabled={content.sections.at(-1)?.id === activeSection.id} aria-label="Move section down"><ArrowDown className="h-4 w-4" /></Button><Button size="sm" variant="outline" onClick={() => setPreviewSection(previewSection === activeSection.id ? null : activeSection.id)}><Eye className="mr-2 h-4 w-4" />{previewSection === activeSection.id ? 'Edit' : 'Preview'}</Button></div></div>
                {previewSection === activeSection.id ? <div className="prose prose-slate dark:prose-invert min-h-72 max-w-none rounded-lg border bg-background p-4"><ReactMarkdown rehypePlugins={[rehypeSanitize]}>{activeSection.body}</ReactMarkdown></div> : <Textarea id="section-body" value={activeSection.body} onChange={(event) => updateSection(activeSection.id, { body: event.target.value })} className="min-h-[300px] font-mono text-sm" />}
                <Button variant="destructive" size="sm" onClick={() => removeSection(activeSection.id)}><Trash2 className="mr-2 h-4 w-4" />Remove section</Button>
              </div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          <Card><CardHeader><CardTitle>Team identity</CardTitle><CardDescription>Optional public-facing group name.</CardDescription></CardHeader><CardContent className="space-y-2"><Label htmlFor="docs-team-name">Team name</Label><Input id="docs-team-name" value={content.team_name ?? ''} onChange={(event) => setContent((previous) => ({ ...previous, team_name: event.target.value }))} /></CardContent></Card>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Team and contributors</h3><p className="text-sm text-muted-foreground">Only publish information that each contributor has approved.</p></div><Button variant="outline" onClick={() => setContent((previous) => ({ ...previous, team: [...previous.team, { id: makeId(), name: '', role: '', contribution: '', link: '', avatar_url: '', email: '', email_public_approved: false }] }))}><Plus className="mr-2 h-4 w-4" />Add person</Button></div>
          {content.team.map((member, index) => <Card key={member.id}><CardHeader className="pb-3"><CardTitle className="text-base">Contributor {index + 1}</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Name</Label><Input value={member.name} onChange={(event) => updateTeamMember(member.id, { name: event.target.value })} /></div>
            <div className="space-y-2"><Label>Role</Label><Input value={member.role} onChange={(event) => updateTeamMember(member.id, { role: event.target.value })} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Contribution</Label><Textarea value={member.contribution} onChange={(event) => updateTeamMember(member.id, { contribution: event.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor={`team-avatar-${member.id}`}>Profile image (optional)</Label><Input id={`team-avatar-${member.id}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadTeamImage(member.id, event.target.files?.[0])} disabled={uploadingTeamId === member.id} /><p className="text-xs text-muted-foreground">Upload resizes and center-crops to 512 × 512 JPEG. Max source size: 10 MB.</p>{uploadingTeamId === member.id && <p role="status" className="text-xs text-muted-foreground">Resizing and uploading…</p>}<Input aria-label="Or use public profile image URL" type="url" value={member.avatar_url} onChange={(event) => updateTeamMember(member.id, { avatar_url: event.target.value })} placeholder="Or paste an https:// image URL" /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Public profile URL (optional; no email)</Label><Input type="url" value={member.link} onChange={(event) => updateTeamMember(member.id, { link: event.target.value })} placeholder="https://…" /></div>
            <div className="space-y-2 sm:col-span-2"><Label htmlFor={`team-email-${member.id}`}>Email (kept private unless approved)</Label><Input id={`team-email-${member.id}`} type="email" value={member.email} onChange={(event) => updateTeamMember(member.id, { email: event.target.value, email_public_approved: false })} placeholder="name@example.com" /><label className="flex items-start gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={member.email_public_approved} onChange={(event) => updateTeamMember(member.id, { email_public_approved: event.target.checked })} className="mt-1" />I confirm this team member approved public display of this email address.</label></div>
            <div className="sm:col-span-2"><Button variant="destructive" size="sm" onClick={() => setContent((previous) => ({ ...previous, team: previous.team.filter((person) => person.id !== member.id) }))}><Trash2 className="mr-2 h-4 w-4" />Remove contributor</Button></div>
          </CardContent></Card>)}
          {!content.team.length && <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No contributor profiles are published.</CardContent></Card>}
        </TabsContent>

        <TabsContent value="changelog" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold">Changelog entries</h3><p className="text-sm text-muted-foreground">Entries are displayed newest first on the public page.</p></div><Button variant="outline" onClick={() => setContent((previous) => ({ ...previous, changelog: [...previous.changelog, { id: makeId(), date: new Date().toISOString().slice(0, 10), title: '', summary: '' }] }))}><Plus className="mr-2 h-4 w-4" />Add entry</Button></div>
          {content.changelog.map((entry, index) => <Card key={entry.id}><CardHeader className="pb-3"><CardTitle className="text-base">Release note {index + 1}</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Date</Label><Input type="date" value={entry.date} onChange={(event) => updateChangelogEntry(entry.id, { date: event.target.value })} /></div>
            <div className="space-y-2"><Label>Title</Label><Input value={entry.title} onChange={(event) => updateChangelogEntry(entry.id, { title: event.target.value })} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Summary</Label><Textarea value={entry.summary} onChange={(event) => updateChangelogEntry(entry.id, { summary: event.target.value })} /></div>
            <div className="sm:col-span-2"><Button variant="destructive" size="sm" onClick={() => setContent((previous) => ({ ...previous, changelog: previous.changelog.filter((item) => item.id !== entry.id) }))}><Trash2 className="mr-2 h-4 w-4" />Remove entry</Button></div>
          </CardContent></Card>)}
          {!content.changelog.length && <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No changelog entries yet.</CardContent></Card>}
        </TabsContent>

        <TabsContent value="settings">
          <Card><CardHeader><CardTitle>Page settings</CardTitle><CardDescription>These values appear in the public documentation hero.</CardDescription></CardHeader><CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="docs-title">Page title</Label><Input id="docs-title" value={content.title} onChange={(event) => setContent((previous) => ({ ...previous, title: event.target.value }))} /></div>
            <div className="space-y-2"><Label htmlFor="docs-tagline">Tagline</Label><Textarea id="docs-tagline" value={content.tagline} onChange={(event) => setContent((previous) => ({ ...previous, tagline: event.target.value }))} /></div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur">
        <p className="text-xs text-muted-foreground">{changed ? 'Unsaved changes' : lastSaved ? `Saved ${lastSaved}` : `Last draft update ${new Date(row!.draft_updated_at).toLocaleString()}`}</p>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void persist(false)} disabled={saving || !changed}><Save className="mr-2 h-4 w-4" />Save draft</Button><Button onClick={() => void persist(true)} disabled={saving}><Send className="mr-2 h-4 w-4" />{state === 'published' || state === 'scheduled' ? 'Publish updates' : 'Publish'}</Button>{state !== 'draft' && <Button variant="destructive" onClick={() => void unpublish()} disabled={saving}>Unpublish</Button>}</div>
      </div>
      {saving && <p role="status" className="text-sm text-muted-foreground">Saving…</p>}
    </div>
  )
}
