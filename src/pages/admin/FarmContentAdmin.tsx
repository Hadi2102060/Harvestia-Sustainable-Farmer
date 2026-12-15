import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

type Kind = 'facts' | 'calendar'
type Row = Record<string, string> & { id: string }
const columns: Record<Kind, { key: string; label: string }[]> = {
  facts: [{ key: 'fact', label: 'Fact' }, { key: 'category', label: 'Category' }, { key: 'tip', label: 'Tip' }],
  calendar: [{ key: 'crop', label: 'Crop' }, { key: 'season', label: 'Season' }, { key: 'sowing', label: 'Sowing / planting' }, { key: 'fertilizer', label: 'Fertilizer / crop care' }, { key: 'harvest', label: 'Harvest' }, { key: 'tip', label: 'Operation notes' }],
}
const table: Record<Kind, string> = { facts: 'farming_facts', calendar: 'crop_calendar_schedules' }

export function FarmContentAdmin({ kind }: { kind: Kind }) {
  const fields = columns[kind]
  const [rows, setRows] = useState<Row[]>([])
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    // The table comes from the fixed Kind map above; generated table keys do not cover both tables here.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).from(table[kind]).select('*').order('created_at', { ascending: false })
    if (error) toast.error(`Could not load ${kind}: ${error.message}`)
    else setRows((data || []) as Row[])
    setLoading(false)
  }, [kind])
  useEffect(() => { void load() }, [load])

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const payload = Object.fromEntries(fields.map(({ key }) => [key, draft[key]?.trim() || '']))
    if (Object.values(payload).some((value) => !value)) { toast.error('Fill in all fields first.'); return }
    setSaving(true)
    const query = editing
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? (supabase as any).from(table[kind]).update(payload).eq('id', editing)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      : (supabase as any).from(table[kind]).insert(payload)
    const { error } = await query
    if (error) toast.error(`Save failed: ${error.message}`)
    else { toast.success(editing ? 'Updated.' : 'Added.'); setDraft({}); setEditing(null); await load() }
    setSaving(false)
  }
  const edit = (row: Row) => { setEditing(row.id); setDraft(Object.fromEntries(fields.map(({ key }) => [key, row[key] || '']))) }
  const remove = async (id: string) => {
    if (!window.confirm('Delete this entry?')) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from(table[kind]).delete().eq('id', id)
    if (error) toast.error(`Delete failed: ${error.message}`)
    else { toast.success('Deleted.'); await load() }
  }

  const title = kind === 'facts' ? 'Facts' : 'Crop Calendar Operations'
  return <div className="w-full space-y-6 py-2">
    <div><h2 className="text-2xl font-bold">{title}</h2><p className="text-sm text-muted-foreground">Manage the content shown on the public site.</p></div>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
      <Card>
        <CardHeader><CardTitle>{editing ? 'Edit entry' : 'Add entry'}</CardTitle><CardDescription>Enter the content shown on the public site.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-4">
            {fields.map(({ key, label }) => <label key={key} className="space-y-1.5 text-sm"><span className="font-medium">{label}</span>{key === 'tip' || key === 'fact' || key === 'fertilizer' ? <Textarea value={draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} required /> : <Input value={draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} required />}</label>)}
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add entry'}</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setDraft({}) }}>Cancel</Button>}</div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Current entries <span className="text-muted-foreground">({rows.length})</span></CardTitle><CardDescription>Edit or remove existing public content.</CardDescription></CardHeader>
        <CardContent className="max-h-[78vh] space-y-3 overflow-y-auto">
          {loading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading entries…</p> : rows.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No entries yet.</p> : rows.map((row) => <article key={row.id} className="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/20"><div className="grid gap-3 sm:grid-cols-2">{fields.map(({ key, label }) => <div key={key}><div className="text-xs font-semibold text-muted-foreground">{label}</div><p className="whitespace-pre-wrap text-sm">{row[key]}</p></div>)}</div><div className="mt-3 flex gap-2 border-t pt-3"><Button size="sm" variant="outline" onClick={() => edit(row)}>Edit</Button><Button size="sm" variant="destructive" onClick={() => void remove(row.id)}>Delete</Button></div></article>)}
        </CardContent>
      </Card>
    </div>
  </div>
}

export const FactsAdmin = () => <FarmContentAdmin kind="facts" />
export const CropCalendarAdmin = () => <FarmContentAdmin kind="calendar" />
