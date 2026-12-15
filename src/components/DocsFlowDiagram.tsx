import React from 'react'

type FlowNode = { title: string; detail: string; kind?: 'ai' | 'data' | 'logic' }

const diagrams: Record<string, { title: string; description: string; nodes: FlowNode[] }> = {
  architecture: {
    title: 'Application architecture',
    description: 'The app uses Supabase services; AI image analysis and NASA retrieval stay behind Edge Functions.',
    nodes: [
      { title: 'React web app', detail: 'React · TypeScript' },
      { title: 'Supabase', detail: 'Auth · Postgres · RLS', kind: 'data' },
      { title: 'Edge Functions', detail: 'Validate · normalize' },
      { title: 'NASA APIs', detail: 'Supported live products', kind: 'data' },
      { title: 'Gemini Vision', detail: 'Crop image assessment', kind: 'ai' },
    ],
  },
  nasa: {
    title: 'NASA data retrieval',
    description: 'Only supported upstream products are described as live; other visualizations can be demos.',
    nodes: [
      { title: 'Web / mobile', detail: 'Location · date range' },
      { title: 'nasa-data', detail: 'Validate · rate limit' },
      { title: 'NASA sources', detail: 'POWER · MODIS · SMAP · GPM', kind: 'data' },
      { title: 'Normalize/cache', detail: 'Supabase Postgres', kind: 'data' },
      { title: 'Charts / map', detail: 'GIBS imagery layers' },
    ],
  },
  gemini: {
    title: 'Gemini Vision image assessment',
    description: 'The uploaded image is sent to Gemini by the server-side function; the browser does not hold the Gemini key.',
    nodes: [
      { title: 'User image', detail: 'Crop photo · optional hint' },
      { title: 'Edge validation', detail: 'Type · size · rate limit' },
      { title: 'Gemini Vision', detail: 'Image assessment', kind: 'ai' },
      { title: 'Structured result', detail: 'JSON · confidence · advice' },
      { title: 'Scanner UI', detail: 'Initial aid, not diagnosis' },
    ],
  },
  simulation: {
    title: 'Deterministic simulation',
    description: 'Simulation math runs as application logic and is separate from Gemini and other LLMs.',
    nodes: [
      { title: 'Scenario inputs', detail: 'Crop · soil · mode' },
      { title: 'Farm decisions', detail: 'Irrigation · fertilizer' },
      { title: 'TypeScript rules', detail: 'Simplified heuristics', kind: 'logic' },
      { title: 'Scenario state', detail: 'Moisture · yield · cost', kind: 'logic' },
      { title: 'Learning feedback', detail: 'Illustrative estimates' },
    ],
  },
}

export function DocsFlowDiagram({ kind }: { kind: keyof typeof diagrams }) {
  const diagram = diagrams[kind]
  const markerId = `arrow-${kind}`

  if (kind === 'architecture') {
    const nodes = [
      { x: 20, y: 96, title: 'React web app', detail: 'React · TypeScript', kind: 'app' },
      { x: 245, y: 96, title: 'Supabase', detail: 'Auth · Postgres · RLS', kind: 'data' },
      { x: 500, y: 30, title: 'nasa-data', detail: 'Validate · normalize · cache', kind: 'data' },
      { x: 500, y: 162, title: 'crop-disease-vision', detail: 'Server-side image analysis', kind: 'ai' },
      { x: 740, y: 30, title: 'NASA sources', detail: 'POWER · MODIS · SMAP · GPM', kind: 'data' },
      { x: 740, y: 162, title: 'Gemini Vision', detail: 'Initial crop assessment', kind: 'ai' },
    ] as const
    const nodeStyle = (nodeKind: string) => nodeKind === 'ai'
      ? { fill: 'hsl(var(--primary) / 0.12)', stroke: 'hsl(var(--primary) / 0.5)' }
      : nodeKind === 'data'
        ? { fill: 'hsl(205 75% 50% / 0.11)', stroke: 'hsl(205 75% 50% / 0.45)' }
        : { fill: 'hsl(var(--muted))', stroke: 'hsl(var(--border))' }
    return (
      <figure className="my-6 overflow-hidden rounded-2xl border bg-card p-4 sm:p-6">
        <figcaption className="mb-4"><p className="font-semibold">{diagram.title}</p><p className="mt-1 text-sm text-muted-foreground">The app uses separate data and vision services. The NASA and Gemini paths do not call each other.</p></figcaption>
        <div className="overflow-x-auto pb-2" role="img" aria-label="React web app connects to Supabase; separate NASA and crop-disease Edge Functions connect to NASA sources and Gemini Vision">
          <svg viewBox="0 0 925 255" className="h-auto min-w-[780px] w-full" aria-hidden="true">
            <defs><marker id={markerId} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="hsl(var(--muted-foreground))" /></marker></defs>
            <path d="M185 131 H245" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <path d="M410 131 H455 V65 H500" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <path d="M455 131 V197 H500" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <path d="M665 65 H740" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <path d="M665 197 H740" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            {nodes.map((node) => {
              const style = nodeStyle(node.kind)
              return <g key={node.title}><rect x={node.x} y={node.y} width="165" height="68" rx="14" fill={style.fill} stroke={style.stroke} /><text x={node.x + 82.5} y={node.y + 29} textAnchor="middle" fill="hsl(var(--foreground))" fontSize="12" fontWeight="600">{node.title}</text><text x={node.x + 82.5} y={node.y + 49} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="9.5">{node.detail}</text></g>
            })}
          </svg>
        </div>
        <p className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-muted-foreground">The agricultural simulation runs as deterministic TypeScript logic in the app; it is not an LLM or an Edge Function.</p>
      </figure>
    )
  }

  const nodeWidth = 152
  const nodeHeight = 76
  const gap = 20
  const startX = 20
  const y = 46
  const width = startX * 2 + diagram.nodes.length * nodeWidth + (diagram.nodes.length - 1) * gap

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border bg-card p-4 sm:p-6">
      <figcaption className="mb-4">
        <p className="font-semibold">{diagram.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{diagram.description}</p>
      </figcaption>
      <div className="overflow-x-auto pb-2" role="img" aria-label={`${diagram.title}: ${diagram.nodes.map((node) => node.title).join(' to ')}`}>
        <svg viewBox={`0 0 ${width} 150`} className="h-auto min-w-[780px] w-full" aria-hidden="true">
          <defs>
            <marker id={markerId} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="hsl(var(--muted-foreground))" />
            </marker>
          </defs>
          {diagram.nodes.slice(0, -1).map((_, index) => {
            const x1 = startX + (index + 1) * nodeWidth + index * gap + 2
            const x2 = x1 + gap - 4
            return <line key={`edge-${index}`} x1={x1} y1={y + nodeHeight / 2} x2={x2} y2={y + nodeHeight / 2} stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
          })}
          {diagram.nodes.map((node, index) => {
            const x = startX + index * (nodeWidth + gap)
            const fill = node.kind === 'ai' ? 'hsl(var(--primary) / 0.12)' : node.kind === 'data' ? 'hsl(205 75% 50% / 0.11)' : node.kind === 'logic' ? 'hsl(35 85% 52% / 0.14)' : 'hsl(var(--muted))'
            const stroke = node.kind === 'ai' ? 'hsl(var(--primary) / 0.5)' : node.kind === 'data' ? 'hsl(205 75% 50% / 0.45)' : node.kind === 'logic' ? 'hsl(35 85% 52% / 0.55)' : 'hsl(var(--border))'
            return (
              <g key={node.title}>
                <rect x={x} y={y} width={nodeWidth} height={nodeHeight} rx="14" fill={fill} stroke={stroke} />
                <text x={x + nodeWidth / 2} y={y + 31} textAnchor="middle" fill="hsl(var(--foreground))" fontSize="13" fontWeight="600">{node.title}</text>
                <text x={x + nodeWidth / 2} y={y + 52} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="10">{node.detail}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-primary" /> Application / AI service</span>
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Data service</span>
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Deterministic logic</span>
      </div>
    </figure>
  )
}
