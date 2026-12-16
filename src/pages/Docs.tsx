import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, CircleDot, Download, ExternalLink, FileText, FlaskConical, Leaf, Loader2, Mail, Map, Printer, Satellite, Search, Share2, ShieldCheck, Sparkles, Sprout } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DocsFlowDiagram } from '@/components/DocsFlowDiagram'
import { supabase } from '@/integrations/supabase/client'
import { isPublicationActive, parseDocumentationContent, type ProjectDocumentationContent, type ProjectDocumentationRecord } from '@/lib/projectDocumentation'
import { useToast } from '@/hooks/use-toast'

const demoLinks = [
  { label: 'Courses and lessons', to: '/courses', icon: BookOpen, note: 'Learning content and progress' },
  { label: 'Farm simulation', to: '/simulation', icon: FlaskConical, note: 'Explore rule-based scenarios' },
  { label: 'Disease scanner', to: '/disease-scanner', icon: Sparkles, note: 'Gemini Vision image assessment' },
  { label: 'Field mapping', to: '/field-mapping', icon: Map, note: 'Map views and field tools' },
  { label: 'NASA data views', to: '/#environmental-data', icon: Satellite, note: 'Environmental charts and maps' },
  { label: 'Community forum', to: '/community', icon: Leaf, note: 'Posts and replies' },
]

const pitchHighlights = [
  {
    title: 'Learn',
    description: 'Build practical knowledge through agriculture courses, quizzes, and story journeys.',
    to: '/courses',
    icon: BookOpen,
    action: 'Explore learning',
  },
  {
    title: 'Experiment',
    description: 'Explore crop, soil, irrigation, and fertilizer trade-offs in an educational simulation.',
    to: '/simulation',
    icon: FlaskConical,
    action: 'Try the simulation',
  },
  {
    title: 'Connect to Earth data',
    description: 'Explore supported NASA observations alongside farm learning—not as forecasts or field advice.',
    to: '/#environmental-data',
    icon: Satellite,
    action: 'View data tools',
  },
]

const implementedFeatures = [
  { title: 'Courses and lessons', to: '/courses', group: 'Learning' },
  { title: 'Quizzes and results', to: '/quizzes', group: 'Learning' },
  { title: 'Story journeys', to: '/story', group: 'Learning' },
  { title: 'Farming simulation', to: '/simulation', group: 'Simulation' },
  { title: 'Mini-games', to: '/mini-games', group: 'Engagement' },
  { title: 'Disease scanner', to: '/disease-scanner', group: 'Farm tools' },
  { title: 'Crop calendar', to: '/crop-calendar', group: 'Farm tools' },
  { title: 'Field mapping', to: '/field-mapping', group: 'Farm tools' },
  { title: 'Livestock grazing', to: '/livestock-grazing', group: 'Farm tools' },
  { title: 'Community forum', to: '/community', group: 'Community' },
  { title: 'Certificates', to: '/certificates', group: 'Progress' },
  { title: 'Profile and achievements', to: '/profile', group: 'Progress' },
]

const edgeFunctionDocs = [
  { name: 'nasa-data', method: 'POST', path: '/functions/v1/nasa-data', auth: 'Supabase Auth JWT (verify_jwt enabled)', purpose: 'Validates location, date range and data type; retrieves supported NASA products; normalizes and caches responses.' },
  { name: 'crop-disease-vision', method: 'POST', path: '/functions/v1/crop-disease-vision', auth: 'Supabase Auth JWT (verify_jwt enabled)', purpose: 'Validates image input and calls Gemini Vision server-side for an initial crop-image assessment.' },
]

const sectionIcons: Record<string, typeof FileText> = {
  overview: Sprout,
  'problem-solution': Leaf,
  'users-impact': CircleDot,
  'why-now': CircleDot,
  'product-features': BookOpen,
  'feature-matrix': CheckCircle2,
  'screenshots-demo': ExternalLink,
  'market-opportunity': CircleDot,
  'business-model': CircleDot,
  traction: CircleDot,
  competition: CircleDot,
  'unique-advantage': Sprout,
  'go-to-market': ArrowUpRight,
  vision: Sprout,
  technology: FlaskConical,
  architecture: Satellite,
  'data-flow': ArrowDown,
  'nasa-data': Satellite,
  'gemini-vision': Sparkles,
  'simulation-method': FlaskConical,
  'backend-functions': CircleDot,
  'api-documentation': CircleDot,
  'data-layer': ShieldCheck,
  'ai-layer': Sparkles,
  'security-privacy': ShieldCheck,
  'testing-limitations': CheckCircle2,
  performance: FlaskConical,
  'analytics-kpis': CircleDot,
  roadmap: ArrowUpRight,
  team: CircleDot,
  changelog: CalendarDays,
}

const statusLabels = {
  live: { label: 'Live data / integration', variant: 'default' as const },
  static: { label: 'Documentation', variant: 'secondary' as const },
  planned: { label: 'Planned', variant: 'outline' as const },
}

function DocumentationBody({ children }: { children: string }) {
  return (
    <div className="prose prose-slate dark:prose-invert max-w-none prose-a:text-primary prose-headings:scroll-mt-24 prose-li:my-1 prose-p:leading-7">
      <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{children}</ReactMarkdown>
    </div>
  )
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

function DocsLoading() {
  return <div className="grid min-h-[55vh] place-items-center"><div className="flex items-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading published documentation…</div></div>
}

export default function Docs() {
  const { toast } = useToast()
  const [record, setRecord] = useState<ProjectDocumentationRecord | null>(null)
  const [content, setContent] = useState<ProjectDocumentationContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    const loadPublishedDocumentation = async (initialLoad = false) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error: queryError } = await (supabase as any).from('project_documentation')
          .select('published_content,is_published,publish_at,unpublish_at,updated_at')
          .eq('id', 'harvestia')
          .maybeSingle() as { data: ProjectDocumentationRecord | null; error: { message: string } | null }
        if (!active) return
        if (queryError) {
          console.error('Could not load public documentation:', queryError)
          setError('Documentation is temporarily unavailable. Please try again later.')
        }
        else {
          setError(null)
          setRecord(data)
          setContent(data ? parseDocumentationContent(data.published_content) : null)
        }
      } catch (reason) {
        console.error('Could not load public documentation:', reason)
        if (active) setError('Documentation is temporarily unavailable. Please try again later.')
      } finally {
        if (active && initialLoad) setLoading(false)
      }
    }

    void loadPublishedDocumentation(true)
    const channel = supabase.channel('published-project-documentation')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_documentation', filter: 'id=eq.harvestia' }, () => {
        void loadPublishedDocumentation()
      })
      .subscribe()
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void loadPublishedDocumentation()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const refreshInterval = window.setInterval(() => void loadPublishedDocumentation(), 30_000)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.clearInterval(refreshInterval)
      void supabase.removeChannel(channel)
    }
  }, [])

  const sections = useMemo(() => content?.sections ?? [], [content])
  const visibleSections = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return sections
    return sections.filter((section) => `${section.title} ${section.body}`.toLowerCase().includes(term)
      || (section.id === 'team' && content?.team.some((member) => `${member.name} ${member.role} ${member.contribution}`.toLowerCase().includes(term)))
      || (section.id === 'changelog' && content?.changelog.some((entry) => `${entry.title} ${entry.summary}`.toLowerCase().includes(term))))
  }, [sections, search, content])
  const publicationActive = record ? isPublicationActive(record.is_published, record.publish_at, record.unpublish_at) : false

  useEffect(() => {
    const previousTitle = document.title
    const restore: Array<() => void> = []
    const title = content?.title || 'Harvestia project documentation'
    const summary = (content?.sections.find((section) => section.id === 'overview')?.body || content?.tagline || 'Climate-smart agriculture learning, simulation, and farm tools.')
      .replace(/[#*_`()]/g, '')
      .replace(/\[/g, '')
      .replace(/\]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160)
    const canonicalUrl = 'https://harvestia.cftechlab.tech/docs'
    const imageUrl = new URL('/Team%20logo.jpg', window.location.origin).href

    const setHeadAttribute = (selector: string, tagName: 'meta' | 'link', key: string, keyValue: string, value: string, attribute: string) => {
      let element = document.head.querySelector<HTMLElement>(selector)
      const created = !element
      if (!element) {
        element = document.createElement(tagName)
        element.setAttribute(key, keyValue)
        document.head.append(element)
      }
      const previousValue = element.getAttribute(attribute)
      element.setAttribute(attribute, value)
      restore.push(() => {
        if (created) element?.remove()
        else if (previousValue === null) element?.removeAttribute(attribute)
        else element?.setAttribute(attribute, previousValue)
      })
    }

    document.title = publicationActive ? `${title} | Harvestia` : 'Harvestia project documentation'
    setHeadAttribute('meta[name="description"]', 'meta', 'name', 'description', summary, 'content')
    setHeadAttribute('meta[name="robots"]', 'meta', 'name', 'robots', publicationActive ? 'index,follow,max-image-preview:large' : 'noindex,nofollow', 'content')
    setHeadAttribute('link[rel="canonical"]', 'link', 'rel', 'canonical', canonicalUrl, 'href')
    setHeadAttribute('meta[property="og:title"]', 'meta', 'property', 'og:title', title, 'content')
    setHeadAttribute('meta[property="og:description"]', 'meta', 'property', 'og:description', summary, 'content')
    setHeadAttribute('meta[property="og:url"]', 'meta', 'property', 'og:url', canonicalUrl, 'content')
    setHeadAttribute('meta[property="og:image"]', 'meta', 'property', 'og:image', imageUrl, 'content')
    setHeadAttribute('meta[name="twitter:title"]', 'meta', 'name', 'twitter:title', title, 'content')
    setHeadAttribute('meta[name="twitter:description"]', 'meta', 'name', 'twitter:description', summary, 'content')
    setHeadAttribute('meta[name="twitter:image"]', 'meta', 'name', 'twitter:image', imageUrl, 'content')

    const jsonLd = document.createElement('script')
    jsonLd.id = 'harvestia-docs-jsonld'
    jsonLd.type = 'application/ld+json'
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: title,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      url: canonicalUrl,
      description: summary,
      image: imageUrl,
      featureList: implementedFeatures.map((feature) => feature.title),
    })
    if (publicationActive && content) document.head.append(jsonLd)

    return () => {
      document.title = previousTitle
      restore.reverse().forEach((restoreElement) => restoreElement())
      jsonLd.remove()
    }
  }, [content, publicationActive])

  const downloadMarkdown = () => {
    if (!content) return
    const team = content.team.map((member) => `### ${member.name}\n\n**${member.role}**\n\n${member.contribution}${member.email && member.email_public_approved ? `\n\nEmail: ${member.email}` : ''}`).join('\n\n')
    const changes = content.changelog.map((entry) => `### ${entry.date} — ${entry.title}\n\n${entry.summary}`).join('\n\n')
    const markdown = `# ${content.title}\n\n${content.tagline}\n\n${sections.map((section) => `## ${section.title}\n\n${section.body}`).join('\n\n')}\n\n## Team\n\n${team}\n\n## Changelog\n\n${changes}`
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'harvestia-project-docs.md'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const shareDocs = async () => {
    try {
      if (navigator.share) await navigator.share({ title: content?.title, url: window.location.href })
      else {
        await navigator.clipboard.writeText(window.location.href)
        toast({ title: 'Documentation link copied' })
      }
    } catch {
      toast({ title: 'Could not share link', description: 'Copy the page URL from your browser.' })
    }
  }

  if (loading) return <DocsLoading />
  if (error) return (
    <div className="container max-w-3xl py-20"><Alert variant="destructive"><AlertTitle>Documentation unavailable</AlertTitle><AlertDescription>{error}</AlertDescription></Alert></div>
  )
  if (!record || !content || !publicationActive) return (
    <div className="container max-w-3xl py-24 text-center">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-muted"><FileText className="h-6 w-6 text-muted-foreground" /></div>
      <h1 className="text-2xl font-bold">Documentation is not currently published</h1>
      <p className="mt-2 text-muted-foreground">Please check back later.</p>
      <Button asChild className="mt-6"><Link to="/">Return to Harvestia</Link></Button>
    </div>
  )

  return (
    <main className="min-h-screen bg-background">
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-emerald-500/10 via-background to-sky-500/10">
        <div className="w-full px-4 py-12 sm:px-6 sm:py-16 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:px-10 lg:py-20 2xl:px-14">
          <div className="max-w-3xl">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <Badge variant="secondary"><FileText className="mr-1.5 h-3.5 w-3.5" /> Project documentation</Badge>
              <Badge variant="outline"><span className="mr-1.5 h-2 w-2 rounded-full bg-emerald-500" /> Published</Badge>
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">{content.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">{content.tagline}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><a href="https://harvestia.vercel.app" target="_blank" rel="noreferrer">Open live app <ArrowUpRight className="ml-2 h-4 w-4" /></a></Button>
              <Button asChild size="lg" variant="outline"><a href="#product-features">Explore product</a></Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={downloadMarkdown}><Download className="mr-2 h-4 w-4" />Markdown</Button>
              <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Save PDF</Button>
              <Button variant="ghost" size="sm" onClick={() => void shareDocs()}><Share2 className="mr-2 h-4 w-4" />Share</Button>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">Published documentation · Last updated {new Date(record.updated_at).toLocaleDateString()}</p>
          </div>
          <div className="hidden w-56 place-items-center rounded-[2rem] border bg-card/80 p-5 shadow-xl backdrop-blur lg:grid">
            <img src="/Team%20logo.jpg" alt="Harvestia project mark" className="aspect-square w-full rounded-2xl object-contain" />
            <p className="mt-3 text-sm font-medium">Sustainable agriculture learning</p>
          </div>
          <div className="mt-8 border-t border-border/60 pt-7 lg:col-span-2">
            <div className="mb-4">
              <p className="text-sm font-semibold text-primary">The pitch in 10 seconds</p>
              <p className="mt-1 text-sm text-muted-foreground">One learning journey: understand a practice, explore a decision, then view the environmental context.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {pitchHighlights.map(({ title, description, to, icon: Icon, action }) => (
                <Link key={title} to={to} className="group rounded-xl border bg-card/80 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                  <div className="flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>{title}</div>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
                  <span className="mt-4 inline-flex items-center text-sm font-medium text-primary">{action}<ArrowUpRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid w-full gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10 lg:px-10 lg:py-12 2xl:px-14">
        <aside className="min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
          <p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:block">Pitch deck sections</p>
          <label className="relative mb-3 block">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input aria-label="Search documentation" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this deck" className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <nav aria-label="Documentation sections" className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
            {visibleSections.map((section) => (
              <a key={section.id} href={`#${section.id}`} className="block shrink-0 rounded-lg border px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-muted hover:text-foreground lg:border-transparent">
                {section.title}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-8">
          {visibleSections.map((section) => {
            const Icon = sectionIcons[section.id] ?? FileText
            const status = statusLabels[section.status]
            return (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <Card className="overflow-hidden border-border/80 shadow-sm">
                  <CardHeader className="gap-3 border-b bg-muted/20 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                      <CardTitle className="text-xl">{section.title}</CardTitle>
                    </div>
                    <Badge variant={status.variant} className="w-fit">{status.label}</Badge>
                  </CardHeader>
                  <CardContent className="p-5 sm:p-7">
                    <DocumentationBody>{section.body}</DocumentationBody>
                    {section.id === 'architecture' && <DocsFlowDiagram kind="architecture" />}
                    {section.id === 'data-flow' && <><DocsFlowDiagram kind="nasa" /><DocsFlowDiagram kind="gemini" /><DocsFlowDiagram kind="simulation" /></>}
                    {section.id === 'screenshots-demo' && (
                      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {demoLinks.map(({ label, to, icon: LinkIcon, note }) => (
                          <Link key={to} to={to} className="group rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                            <div className="flex items-center justify-between"><LinkIcon className="h-5 w-5 text-primary" /><ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div>
                            <p className="mt-4 font-medium">{label}</p><p className="mt-1 text-sm text-muted-foreground">{note}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                    {section.id === 'feature-matrix' && (
                      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {implementedFeatures.map((feature) => (
                          <Link key={feature.to} to={feature.to} className="rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30">
                            <div className="flex items-center justify-between gap-2"><span className="font-medium">{feature.title}</span><Badge variant="default" className="shrink-0">Implemented</Badge></div>
                            <p className="mt-2 text-xs text-muted-foreground">{feature.group} · Open feature <ArrowUpRight className="inline h-3 w-3" /></p>
                          </Link>
                        ))}
                      </div>
                    )}
                    {section.id === 'api-documentation' && (
                      <div className="mt-6 grid gap-4 lg:grid-cols-2">
                        {edgeFunctionDocs.map((endpoint) => <Card key={endpoint.name} className="bg-muted/20"><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle className="text-base">{endpoint.name}</CardTitle><Badge variant="secondary">{endpoint.method}</Badge></div><CardDescription className="break-all font-mono text-xs">{endpoint.path}</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><p>{endpoint.purpose}</p><p className="text-xs text-muted-foreground">Auth: {endpoint.auth}</p></CardContent></Card>)}
                        <p className="text-xs text-muted-foreground lg:col-span-2">The Edge Function configuration is documented in the repository. Public uptime and response-time monitoring are not available here.</p>
                      </div>
                    )}
                    {section.id === 'team' && (
                      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {content.team_name && <h3 className="text-lg font-semibold sm:col-span-2 xl:col-span-3">{content.team_name}</h3>}
                        {content.team.length ? content.team.map((member) => (
                          <div key={member.id} className="rounded-xl border bg-card p-5">
                            <div className="mb-4 flex items-center gap-3"><div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-primary/10 text-center text-lg font-semibold leading-[3.5rem] text-primary">{member.name.slice(0, 1).toUpperCase()}<img src={safeExternalUrl(member.avatar_url) ?? undefined} alt={`${member.name} profile`} className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none' }} /></div><div><p className="font-semibold">{member.name}</p><p className="text-sm text-primary">{member.role}</p></div></div>
                            <p className="text-sm leading-6 text-muted-foreground">{member.contribution}</p>
                            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                              {member.email && member.email_public_approved && <a href={`mailto:${member.email}`} className="inline-flex items-center text-muted-foreground hover:text-primary"><Mail className="mr-1.5 h-3.5 w-3.5" />{member.email}</a>}
                              {safeExternalUrl(member.link) && <a href={safeExternalUrl(member.link) ?? undefined} target="_blank" rel="noreferrer" className="inline-flex items-center text-primary hover:underline">Public profile <ExternalLink className="ml-1.5 h-3.5 w-3.5" /></a>}
                            </div>
                          </div>
                        )) : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">No individual contributor profiles are published.</p>}
                      </div>
                    )}
                    {section.id === 'changelog' && (
                      <div className="mt-6 space-y-3">
                        {content.changelog.length ? [...content.changelog].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => (
                          <article key={entry.id} className="rounded-xl border p-4"><time className="text-xs font-medium text-muted-foreground">{entry.date}</time><h3 className="mt-1 font-semibold">{entry.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{entry.summary}</p></article>
                        )) : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No changelog entries have been published yet.</p>}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>
            )
          })}
          {!visibleSections.length && <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">{sections.length ? `No sections match “${search}”.` : 'No documentation sections have been published yet.'}</CardContent></Card>}
        </div>
      </div>

      <footer className="border-t bg-muted/20">
        <div className="flex w-full flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10 2xl:px-14">
          <span>Harvestia — Sustainable Farmer</span>
          <div className="flex flex-wrap gap-5">
            <a href="https://harvestia.vercel.app" target="_blank" rel="noreferrer" className="inline-flex items-center hover:text-foreground">Vercel deployment <ExternalLink className="ml-1.5 h-3.5 w-3.5" /></a>
            <a href="https://github.com/hcsarker/Harvestia-Sustainable-Farmer" target="_blank" rel="noreferrer" className="inline-flex items-center hover:text-foreground">Source repository <ExternalLink className="ml-1.5 h-3.5 w-3.5" /></a>
          </div>
        </div>
      </footer>
    </main>
  )
}
