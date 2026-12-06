// The station screens (docs/station-plan.md §6): the linked files, a new
// link, one linked file, name matching. The platform shows no sheet of its
// own: it only links. Built from the registry (CLAUDE.md §4); copy from
// naf-terms.md «أوراق العمل», icons from naf-icons.md «أوراق العمل».

import { useEffect, useState, type ReactNode } from 'react'
import {
  ChevronLeft,
  CircleCheck,
  CirclePause,
  CirclePlay,
  ExternalLink,
  KeyRound,
  Link2,
  Link2Off,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sheet,
  TriangleAlert,
  Undo2,
  Unlink,
} from 'lucide-react'
import type { CurrentUser } from '@naf-sheets/shared'
import { formatNumber } from '@/registry/naf/lib/format'
import { Badge } from '@/registry/naf/ui/badge'
import { Button } from '@/registry/naf/ui/button'
import { Card } from '@/registry/naf/ui/card'
import { Checkbox } from '@/registry/naf/ui/checkbox'
import { confirmDialog } from '@/registry/naf/ui/dialogs'
import { Field, FieldHint, FieldMessage, Label } from '@/registry/naf/ui/field'
import { Input } from '@/registry/naf/ui/input'
import { PageHeader } from '@/registry/naf/ui/page-header'
import { Radio, RadioGroup } from '@/registry/naf/ui/radio-group'
import { Select } from '@/registry/naf/ui/select'
import { Spinner } from '@/registry/naf/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/registry/naf/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/naf/ui/tabs'
import { EmptyState } from '../components/EmptyState'
import { Layout, useNotify, useShellState } from '../components/Layout'
import { Failed, Loading, Note, Section, Status } from '../components/ui'
import { errorMessage } from '../lib/api'
import { Link, navigate } from '../lib/router'
import { t } from '../strings'
import { stationApi, type FirstSyncReference, type Inspection, type LinkDetail, type LinkRequest, type LinkSummary, type NamesResponse, type Preview, type StationAlert } from './api'
import { s } from './strings'

type Load<T> = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; data: T }

function useLoad<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: unknown[]): [Load<T>, () => void] {
  const [state, setState] = useState<Load<T>>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetcher(controller.signal).then(
      (data) => setState({ kind: 'ready', data }),
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ kind: 'error', message: errorMessage(error) })
      },
    )
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])
  return [state, () => setAttempt((n) => n + 1)]
}

/** A plain-click SPA link styled as a registry Button. */
function LinkButton({ href, children, variant, size }: { href: string; children: ReactNode; variant?: 'default' | 'outline' | 'ghost'; size?: 'sm' | 'md' }) {
  return (
    <Button asChild variant={variant} size={size}>
      <Link href={href}>{children}</Link>
    </Button>
  )
}

/** «تعمل» / «متوقفة مؤقتاً» (naf-icons.md «حالة المزامنة»). */
function SyncState({ paused }: { paused: boolean }) {
  return paused ? (
    <Status icon={CirclePause} variant="warning">
      {s.links.paused}
    </Status>
  ) : (
    <Status icon={CirclePlay} variant="success">
      {s.links.active}
    </Status>
  )
}

/** «لا مشكلات» / «مشكلات: ‹N›». */
function ProblemsState({ count }: { count: number }) {
  return count === 0 ? (
    <Status icon={CircleCheck} variant="success">
      {s.links.noProblems}
    </Status>
  ) : (
    <Status icon={TriangleAlert} variant="warning">
      {s.links.problems(formatNumber(count))}
    </Status>
  )
}

// --- الملفات المربوطة -----------------------------------------------------------------

export function LinksScreen({ user }: { user: CurrentUser | null }) {
  const [load, retry] = useLoad((signal) => stationApi.links(signal), [])
  const isAdmin = user?.role === 'admin'
  const links = load.kind === 'ready' ? load.data.links : []
  const add = isAdmin ? (
    <LinkButton href="/links/new">
      <Plus aria-hidden="true" />
      {s.links.add}
    </LinkButton>
  ) : null
  return (
    <Layout section="links" screen="station-links">
      <PageHeader title={s.links.title} description={s.links.lead} actions={add} />
      <SetupWarning />
      {load.kind === 'loading' ? <Loading text={s.links.loading} /> : null}
      {load.kind === 'error' ? <Failed message={load.message} retry={retry} /> : null}
      {load.kind === 'ready' && links.length === 0 ? (
        <EmptyState icon={Link2} body={s.links.empty}>
          {add}
        </EmptyState>
      ) : null}
      {load.kind === 'ready' && links.length > 0 ? (
        <div className="grid gap-4 @workspace-grid:grid-cols-2">
          {links.map((l) => (
            <LinkCard key={l.id} link={l} />
          ))}
        </div>
      ) : null}
    </Layout>
  )
}

/** On the linked files: a link cannot sync without the sync account and the Google key; says where to fix it. */
function SetupWarning() {
  const [load] = useLoad((signal) => stationApi.status(signal), [])
  if (load.kind !== 'ready') return null
  const { basecamp, google } = load.data
  if (basecamp?.status === 'active' && google !== null) return null
  return (
    <Note tone="warning" actions={<LinkButton href="/settings" size="sm" variant="outline">{s.setup.open}</LinkButton>}>
      {s.setup.incomplete}
    </Note>
  )
}

/** The three things a link needs (§5), in Settings. */
export function SetupCard({ isAdmin }: { isAdmin: boolean }) {
  const [load] = useLoad((signal) => stationApi.status(signal), [])
  if (load.kind !== 'ready') return null
  const { basecamp, google, email } = load.data
  const bcOk = basecamp?.status === 'active'
  const next = typeof window === 'undefined' ? '/settings' : window.location.pathname
  const connect = `/auth/basecamp/start?${new URLSearchParams({ service: '1', next }).toString()}`
  const configured = (ok: boolean) =>
    ok ? (
      <Status icon={ShieldCheck} variant="success">
        {s.setup.configured}
      </Status>
    ) : (
      <Status icon={ShieldAlert} variant="destructive">
        {s.setup.notConfigured}
      </Status>
    )
  const bcStatus = bcOk ? (
    <Status icon={Link2} variant="success">
      {s.setup.connected}
    </Status>
  ) : basecamp ? (
    <Status icon={KeyRound} variant="warning">
      {s.setup.expired}
    </Status>
  ) : (
    <Status icon={Link2Off} variant="default">
      {s.setup.notConnected}
    </Status>
  )
  const item = (status: ReactNode, title: string, text: string, action?: ReactNode) => (
    <li className="flex flex-col gap-2 border-b border-border py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-semibold text-foreground">{title}</strong>
        {status}
      </div>
      <p className="text-sm text-muted-foreground">{text}</p>
      {action}
    </li>
  )
  return (
    <Section title={s.setup.title} description={s.setup.lead} testId="station-setup">
      <ul className="flex flex-col">
        {item(
          bcStatus,
          s.setup.basecamp,
          bcOk ? s.setup.basecampOk(basecamp?.name ?? null) : basecamp ? s.setup.basecampExpired : s.setup.basecampMissing,
          isAdmin ? (
            <div>
              <Button asChild size="sm" variant="outline">
                <a href={connect} title={s.setup.basecampHint}>
                  {bcOk ? s.setup.basecampReconnect : s.setup.basecampConnect}
                </a>
              </Button>
            </div>
          ) : null,
        )}
        {item(configured(google !== null), s.setup.google, google ? s.setup.googleOk(google) : s.setup.keyMissing)}
        {item(configured(email), s.setup.email, email ? s.setup.emailOk : s.setup.keyMissing)}
        {item(null, s.setup.schedule, s.setup.scheduleText)}
      </ul>
    </Section>
  )
}

function LinkCard({ link }: { link: LinkSummary }) {
  return (
    <Card asChild>
      <Link href={`/links/${encodeURIComponent(link.id)}`} className="flex flex-col gap-4 p-6 transition-colors hover:bg-accent" data-testid="link-card">
        <div className="flex items-start gap-3">
          <Sheet size={24} className="shrink-0 text-primary" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="truncate text-lg font-semibold text-foreground">
              <bdi>{link.title}</bdi>
            </h2>
            <span className="text-sm text-muted-foreground">{s.links.tabs(link.tabs)}</span>
          </div>
          <ChevronLeft size={20} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="flex flex-wrap gap-2">
          <SyncState paused={link.state === 'paused'} />
          <ProblemsState count={link.problems} />
        </div>
      </Link>
    </Card>
  )
}

// --- ربط ملف -----------------------------------------------------------------------

export function NewLinkScreen({ user }: { user: CurrentUser | null }) {
  if (user && user.role !== 'admin') {
    return (
      <Layout section="links" screen="station-new">
        <PageHeader title={s.wizard.title} description={s.wizard.lead} />
        <Note tone="warning">{t.errors.forbidden}</Note>
      </Layout>
    )
  }
  return <NewLinkWizard />
}

function StepTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground tabular-nums">
        <bdi>{formatNumber(n)}</bdi>
      </span>
      <span>{children}</span>
    </span>
  )
}

function NewLinkWizard() {
  const { reloadLinks } = useShellState()
  const [source, setSource] = useState('')
  const [rolesTab, setRolesTab] = useState('المسميات')
  const [inspection, setInspection] = useState<Load<Inspection> | null>(null)
  const [tabs, setTabs] = useState<number[]>([])
  const [projectId, setProjectId] = useState('')
  const [projects] = useLoad((signal) => stationApi.projects(signal), [])
  /** Tab → existing list id ('' = a new list). */
  const [listOf, setListOf] = useState<Record<number, string>>({})
  const [reference, setReference] = useState<FirstSyncReference>('merge')
  const [lists, setLists] = useState<Load<{ id: number; name: string; linked: boolean }[]> | null>(null)
  const [preview, setPreview] = useState<{ kind: 'loading' } | { kind: 'ready'; data: Preview; for: string } | { kind: 'error'; message: string } | null>(null)
  const [submit, setSubmit] = useState<{ kind: 'idle' } | { kind: 'saving' } | { kind: 'error'; message: string }>({ kind: 'idle' })

  useEffect(() => {
    setListOf({})
    if (!projectId) return setLists(null)
    const controller = new AbortController()
    setLists({ kind: 'loading' })
    stationApi.lists(Number(projectId), controller.signal).then(
      (data) => setLists({ kind: 'ready', data: data.lists }),
      (error: unknown) => {
        if (!controller.signal.aborted) setLists({ kind: 'error', message: errorMessage(error) })
      },
    )
    return () => controller.abort()
  }, [projectId])

  const request = (): LinkRequest => ({
    source,
    bcProjectId: Number(projectId),
    tabs: tabs.map((sheetId) => ({ sheetId, listId: listOf[sheetId] ? Number(listOf[sheetId]) : null })),
    rolesTab,
    reference,
  })
  // The preview stands for exactly these choices; any change asks for a new one.
  const requestKey = JSON.stringify(request())
  const previewed = preview?.kind === 'ready' && preview.for === requestKey
  const usesExisting = tabs.some((x) => Boolean(listOf[x]))

  const showPreview = async () => {
    if (tabs.length === 0) return setSubmit({ kind: 'error', message: s.wizard.needTabs })
    if (!projectId) return setSubmit({ kind: 'error', message: s.wizard.needProject })
    setSubmit({ kind: 'idle' })
    setPreview({ kind: 'loading' })
    try {
      setPreview({ kind: 'ready', data: await stationApi.preview(request()), for: requestKey })
    } catch (error) {
      setPreview({ kind: 'error', message: errorMessage(error) })
    }
  }

  // A changed file or roles tab makes the inspection stale: inspect again before linking.
  const changeInput = (set: (value: string) => void, value: string) => {
    set(value)
    setInspection(null)
    setTabs([])
    setSubmit({ kind: 'idle' })
  }

  const inspect = async () => {
    setInspection({ kind: 'loading' })
    setTabs([])
    try {
      const data = await stationApi.inspect(source, rolesTab)
      setInspection({ kind: 'ready', data })
      setTabs(data.tabs.filter((x) => x.linkable).map((x) => x.sheetId))
    } catch (error) {
      setInspection({ kind: 'error', message: errorMessage(error) })
    }
  }

  const create = async () => {
    if (tabs.length === 0) return setSubmit({ kind: 'error', message: s.wizard.needTabs })
    if (!projectId) return setSubmit({ kind: 'error', message: s.wizard.needProject })
    if (!previewed) return setSubmit({ kind: 'error', message: s.wizard.previewFirst })
    setSubmit({ kind: 'saving' })
    try {
      const { id } = await stationApi.createLink(request())
      reloadLinks()
      navigate(`/links/${encodeURIComponent(id)}`)
    } catch (error) {
      setSubmit({ kind: 'error', message: errorMessage(error) })
    }
  }

  const ready = inspection?.kind === 'ready' ? inspection.data : null
  return (
    <Layout section="links" screen="station-new" width="narrow">
      <PageHeader title={s.wizard.title} description={s.wizard.lead} />
      <Section title={<StepTitle n={1}>{s.wizard.step1}</StepTitle>}>
        <Field>
          <Label htmlFor="source">{s.wizard.step1}</Label>
          <Input id="source" dir="ltr" value={source} onChange={(e) => changeInput(setSource, e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
          <FieldHint>{s.wizard.sourceHint}</FieldHint>
        </Field>
        <Field>
          <Label htmlFor="roles-tab">{s.wizard.rolesTab}</Label>
          <Input id="roles-tab" value={rolesTab} onChange={(e) => changeInput(setRolesTab, e.target.value)} />
          <FieldHint>{s.wizard.rolesTabHint}</FieldHint>
        </Field>
        <div>
          <Button variant="outline" onClick={() => void inspect()} disabled={source.trim() === '' || inspection?.kind === 'loading'}>
            {inspection?.kind === 'loading' ? <Spinner /> : null}
            {inspection?.kind === 'loading' ? s.wizard.inspecting : s.wizard.inspect}
          </Button>
        </div>
        {inspection?.kind === 'error' ? <Note tone="destructive">{inspection.message}</Note> : null}
      </Section>

      {ready ? (
        <>
          <Section
            title={
              <StepTitle n={2}>
                {s.wizard.step2} — <bdi>{ready.title}</bdi>
              </StepTitle>
            }
            description={s.wizard.step2Hint}
          >
            {!ready.hasRolesTab ? <Note tone="warning">{s.wizard.noRolesTab(rolesTab)}</Note> : null}
            <ul className="flex flex-col gap-3">
              {ready.tabs.map((tab) => (
                <li key={tab.sheetId} className="flex flex-col gap-2">
                  {tab.linkable ? (
                    <label className="flex items-start gap-3">
                      <Checkbox
                        className="mt-1"
                        checked={tabs.includes(tab.sheetId)}
                        onChange={(e) => setTabs((cur) => (e.target.checked ? [...cur, tab.sheetId] : cur.filter((x) => x !== tab.sheetId)))}
                      />
                      <span className="flex flex-col gap-1">
                        <strong className="font-semibold text-foreground">
                          <bdi>{tab.title}</bdi>
                        </strong>
                        <span className="text-sm text-muted-foreground">{s.wizard.counts(tab.todos ?? 0, tab.subtasks ?? 0)}</span>
                      </span>
                    </label>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      <bdi>{tab.title}</bdi> — {s.wizard.notLinkable} {tab.reason}
                    </p>
                  )}
                  {tab.linkable && tab.held && tab.held.length > 0 ? (
                    <details className="ps-7 text-sm">
                      <summary className="cursor-pointer text-warning-strong">{s.wizard.held(tab.held.length)}</summary>
                      <ul className="mt-2 flex list-disc flex-col gap-1 ps-4 text-muted-foreground">
                        {tab.held.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
          </Section>

          <Section title={<StepTitle n={3}>{s.wizard.step3}</StepTitle>}>
            {projects.kind === 'loading' ? <Loading text={s.wizard.loadingProjects} /> : null}
            {projects.kind === 'error' ? <Note tone="destructive">{projects.message}</Note> : null}
            {projects.kind === 'ready' ? (
              <Field>
                <Label htmlFor="project">{s.wizard.chooseProject}</Label>
                <Select id="project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                  <option value="">{s.wizard.chooseProject}</option>
                  {projects.data.projects.map((p) => (
                    <option key={p.id} value={String(p.id)} disabled={p.todosetId === null}>
                      {p.name} {p.todosetId === null ? s.wizard.todosOff : ''}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </Section>

          <Section title={<StepTitle n={4}>{s.wizard.step4}</StepTitle>}>
            {lists?.kind === 'loading' ? <Loading text={s.wizard.loadingLists} /> : null}
            {lists?.kind === 'error' ? <Note tone="destructive">{lists.message}</Note> : null}
            {lists?.kind === 'ready'
              ? ready.tabs
                  .filter((tab) => tabs.includes(tab.sheetId))
                  .map((tab) => (
                    <Field key={tab.sheetId}>
                      <Label htmlFor={`list-${tab.sheetId}`}>{s.wizard.listFor(tab.title)}</Label>
                      <Select id={`list-${tab.sheetId}`} value={listOf[tab.sheetId] ?? ''} onChange={(e) => setListOf((cur) => ({ ...cur, [tab.sheetId]: e.target.value }))}>
                        <option value="">{s.wizard.newList}</option>
                        {lists.data.map((l) => (
                          <option key={l.id} value={String(l.id)} disabled={l.linked}>
                            {l.name} {l.linked ? s.wizard.listLinked : ''}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  ))
              : null}
            {usesExisting ? (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 font-semibold text-foreground">{s.wizard.referenceTitle}</legend>
                <p className="text-sm text-muted-foreground">{s.wizard.referenceHint}</p>
                <RadioGroup aria-label={s.wizard.referenceTitle}>
                  {(['merge', 'file', 'basecamp'] as const).map((r) => (
                    <label key={r} className="flex items-start gap-3">
                      <Radio className="mt-1" name="reference" value={r} checked={reference === r} onChange={() => setReference(r)} />
                      <span className="flex flex-col gap-1">
                        <strong className="font-semibold text-foreground">{s.wizard.references[r].label}</strong>
                        <span className="text-sm text-muted-foreground">{s.wizard.references[r].hint}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              </fieldset>
            ) : null}
            <Note tone="info">{s.wizard.firstSync}</Note>
            <div>
              <Button variant="outline" onClick={() => void showPreview()} disabled={preview?.kind === 'loading' || !projectId || tabs.length === 0}>
                {preview?.kind === 'loading' ? <Spinner /> : null}
                {preview?.kind === 'loading' ? s.wizard.previewing : s.wizard.preview}
              </Button>
            </div>
            {preview?.kind === 'error' ? <Note tone="destructive">{preview.message}</Note> : null}
            {preview?.kind === 'ready' ? (
              <>
                {!previewed ? <Note tone="warning">{s.wizard.previewStale}</Note> : null}
                <Table>
                  <TableHeader>
                    <TableRow>
                      {(['tab', 'matched', 'changed', 'toBasecamp', 'toSheet', 'ignored', 'held'] as const).map((k) => (
                        <TableHead key={k} scope="col">
                          {s.wizard.previewColumns[k]}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.data.tabs.map((x) =>
                      x.ok ? (
                        <TableRow key={x.sheetId}>
                          <TableCell>
                            <bdi>{x.title}</bdi>
                          </TableCell>
                          {[x.matched, x.changed, x.toBasecamp, x.toSheet, x.ignored, x.held].map((n, i) => (
                            <TableCell key={i}>
                              <bdi>{formatNumber(n)}</bdi>
                            </TableCell>
                          ))}
                        </TableRow>
                      ) : (
                        <TableRow key={x.sheetId}>
                          <TableCell>
                            <bdi>{x.title}</bdi>
                          </TableCell>
                          <TableCell colSpan={6} className="text-muted-foreground">
                            {x.reason}
                          </TableCell>
                        </TableRow>
                      ),
                    )}
                  </TableBody>
                </Table>
              </>
            ) : null}
            {submit.kind === 'error' ? <FieldMessage tone="error">{submit.message}</FieldMessage> : null}
            <div>
              <Button onClick={() => void create()} disabled={submit.kind === 'saving' || !previewed}>
                {submit.kind === 'saving' ? <Spinner /> : null}
                {submit.kind === 'saving' ? s.wizard.creating : s.wizard.create}
              </Button>
            </div>
          </Section>
        </>
      ) : null}
    </Layout>
  )
}

// --- ملف مربوط -------------------------------------------------------------------------

type Act = (fn: () => Promise<unknown>, done?: string) => Promise<void>

export function LinkScreen({ user, id }: { user: CurrentUser | null; id: string }) {
  const [load, reload] = useLoad((signal) => stationApi.link(id, signal), [id])
  const [busy, setBusy] = useState(false)
  const notify = useNotify()
  const isAdmin = user?.role === 'admin'

  const act: Act = async (fn, done) => {
    setBusy(true)
    try {
      await fn()
      if (done) notify(done, 'success')
      reload()
    } catch (error) {
      notify(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  const detail = load.kind === 'ready' ? load.data : null
  return (
    <Layout section="links" linkId={id} screen="station-link">
      {detail ? (
        <PageHeader
          title={<bdi>{detail.link.title}</bdi>}
          description={
            <span className="flex flex-wrap items-center gap-2">
              <SyncState paused={detail.link.state === 'paused'} />
              <span>{s.links.lastSync(detail.link.last_sync_at)}</span>
            </span>
          }
          actions={<LinkActions link={detail.link} projectUrl={detail.projectUrl} isAdmin={isAdmin} busy={busy} act={act} />}
        />
      ) : null}
      {load.kind === 'loading' ? <Loading text={s.link.loading} /> : null}
      {load.kind === 'error' ? <Failed message={load.message} retry={reload} /> : null}
      {detail ? <LinkBody detail={detail} isAdmin={isAdmin} busy={busy} act={act} /> : null}
    </Layout>
  )
}

function LinkActions({ link, projectUrl, isAdmin, busy, act }: { link: LinkDetail['link']; projectUrl: string | null; isAdmin: boolean; busy: boolean; act: Act }) {
  const { reloadLinks } = useShellState()
  const unlink = async () => {
    const ok = await confirmDialog({ title: s.link.unlink, description: s.link.unlinkBody, confirmLabel: s.link.unlink, destructive: true })
    if (!ok) return
    await act(() =>
      stationApi.deleteLink(link.id).then(() => {
        reloadLinks()
        navigate('/')
      }),
    )
  }
  return (
    <>
      <Button asChild variant="ghost">
        <a href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(link.spreadsheet_id)}/edit`} target="_blank" rel="noreferrer" aria-label={s.link.fileLabel} title={s.link.fileLabel}>
          <ExternalLink aria-hidden="true" />
          {s.link.go}
        </a>
      </Button>
      {projectUrl ? (
        <Button asChild variant="ghost">
          <a href={projectUrl} target="_blank" rel="noreferrer" aria-label={s.link.projectLabel} title={s.link.projectLabel}>
            <ExternalLink aria-hidden="true" />
            {s.link.go}
          </a>
        </Button>
      ) : null}
      {isAdmin ? (
        <>
          <Button disabled={busy} onClick={() => void act(() => stationApi.syncNow(link.id), s.link.syncQueued)}>
            <RefreshCw aria-hidden="true" />
            {s.link.syncNow}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void act(() => stationApi.updateLink(link.id, { state: link.state === 'paused' ? 'active' : 'paused' }))}>
            {link.state === 'paused' ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            {link.state === 'paused' ? s.link.resume : s.link.pause}
          </Button>
          <Button variant="destructive" disabled={busy} onClick={() => void unlink()}>
            <Unlink aria-hidden="true" />
            {s.link.unlink}
          </Button>
        </>
      ) : null}
    </>
  )
}

type LinkTab = 'problems' | 'tabs' | 'history' | 'deleted'

interface ConflictDetail {
  field: string
  localValue: unknown
  remoteValue: unknown
  winner: 'local' | 'remote'
  restoredAt?: string
}

/** A conflict's losing value, as the sheet would show it. */
function lostValue(c: ConflictDetail): string {
  const v = c.winner === 'local' ? c.remoteValue : c.localValue
  if (c.field === 'completed') return s.link.doneValue(v === true)
  return typeof v === 'string' && v !== '' ? v : s.link.emptyValue
}

function conflictOf(detailJson: string | null): ConflictDetail | null {
  if (!detailJson) return null
  try {
    return JSON.parse(detailJson) as ConflictDetail
  } catch {
    return null
  }
}

/** A tab's label with its count in a badge (naf-terms.md «بطاقة الملف المربوط»). */
function CountedLabel({ label, count }: { label: string; count: number }) {
  return (
    <>
      {label}
      {count > 0 ? (
        <Badge variant="default">
          <bdi>{formatNumber(count)}</bdi>
        </Badge>
      ) : null}
    </>
  )
}

function LinkBody({ detail, isAdmin, busy, act }: { detail: LinkDetail; isAdmin: boolean; busy: boolean; act: Act }) {
  const { link, tabs, problems, log, deleted } = detail
  const [view, setView] = useState<LinkTab>(problems.length > 0 ? 'problems' : 'tabs')
  return (
    <Tabs value={view} onValueChange={(v) => setView(v as LinkTab)}>
      <TabsList aria-label={link.title}>
        <TabsTrigger value="problems">
          <CountedLabel label={s.link.problemsTab} count={problems.length} />
        </TabsTrigger>
        <TabsTrigger value="tabs">{s.link.tabs}</TabsTrigger>
        <TabsTrigger value="history">{s.link.history}</TabsTrigger>
        <TabsTrigger value="deleted">
          <CountedLabel label={s.link.deletedTab} count={deleted.filter((d) => !d.restoredAt).length} />
        </TabsTrigger>
      </TabsList>

      <TabsContent value="problems" className="flex flex-col gap-4" data-testid="link-problems">
        {problems.length === 0 ? (
          <EmptyState icon={CircleCheck} body={s.links.noProblems} />
        ) : (
          problemGroups(problems).map((g) => (
            <Section
              key={g.tab}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  <bdi>{g.tab}</bdi>
                  <ProblemsState count={g.items.length} />
                </span>
              }
            >
              <ul className="flex flex-col">
                {g.items.map((p) => (
                  <ProblemItem key={p.key} problem={p} />
                ))}
              </ul>
            </Section>
          ))
        )}
      </TabsContent>

      <TabsContent value="tabs">
        <Section>
          <ul className="flex flex-col gap-2">
            {tabs.map((tab) => (
              <li key={tab.google_sheet_id} className="flex flex-wrap items-center gap-2">
                <Sheet size={16} className="text-muted-foreground" aria-hidden="true" />
                <bdi className="font-medium text-foreground">{tab.title}</bdi>
                {tab.bc_todolist_id === null ? <span className="text-sm text-muted-foreground">— {s.link.noList}</span> : null}
              </li>
            ))}
          </ul>
          {isAdmin ? <RolesTabEditor id={link.id} value={link.roles_tab} act={act} busy={busy} /> : null}
        </Section>
      </TabsContent>

      <TabsContent value="history">
        <Section>
          {log.length === 0 ? <p className="text-muted-foreground">{s.link.noHistory}</p> : null}
          {log.length > 0 ? (
            <Table>
              <TableBody>
                {log.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap">
                      <bdi>{s.date(l.at)}</bdi>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{l.direction === 'to_sheet' ? s.link.toSheet : s.link.toBasecamp}</TableCell>
                    <TableCell>
                      {s.link.actions[l.action] ?? l.action}
                      {l.action === 'conflict' ? <ConflictLine linkId={link.id} logId={l.id} conflict={conflictOf(l.detail_json)} isAdmin={isAdmin} busy={busy} act={act} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
        </Section>
      </TabsContent>

      <TabsContent value="deleted">
        <DeletedPanel linkId={link.id} deleted={deleted} isAdmin={isAdmin} busy={busy} act={act} />
      </TabsContent>
    </Tabs>
  )
}

function ConflictLine({ linkId, logId, conflict, isAdmin, busy, act }: { linkId: string; logId: number; conflict: ConflictDetail | null; isAdmin: boolean; busy: boolean; act: Act }) {
  if (!conflict) return null
  const field = s.link.conflictField[conflict.field]
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{field ? s.link.conflictLost(field, lostValue(conflict)) : null}</span>
      {conflict.restoredAt ? (
        <Badge variant="default">{s.link.valueRestored}</Badge>
      ) : isAdmin && field ? (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act(() => stationApi.restoreConflict(linkId, logId), s.link.restoreValueDone)}>
          <Undo2 aria-hidden="true" className="rtl:-scale-x-100" />
          {s.link.restoreValue}
        </Button>
      ) : null}
    </div>
  )
}

function DeletedPanel({ linkId, deleted, isAdmin, busy, act }: { linkId: string; deleted: LinkDetail['deleted']; isAdmin: boolean; busy: boolean; act: Act }) {
  return (
    <Section description={s.link.deletedLead}>
      {deleted.length === 0 ? <p className="text-muted-foreground">{s.link.noDeleted}</p> : null}
      {deleted.length > 0 ? (
        <Table>
          <TableBody>
            {deleted.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <strong className="font-semibold">
                    <bdi>{d.title}</bdi>
                  </strong>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {s.link.deletedAt} <bdi>{s.date(d.deletedAt)}</bdi>
                </TableCell>
                <TableCell>
                  {d.restoredAt ? (
                    <Badge variant="default">{s.link.restored}</Badge>
                  ) : isAdmin ? (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(() => stationApi.restoreDeleted(linkId, d.id), s.link.restoreDone)}>
                      <Undo2 aria-hidden="true" className="rtl:-scale-x-100" />
                      {s.link.restore}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </Section>
  )
}

type Problem = LinkDetail['problems'][number]

/** Problems by sheet tab (the file-wide ones first), in a stable order. */
export function problemGroups(problems: readonly Problem[]): { tab: string; items: Problem[] }[] {
  const order: Record<StationAlert['kind'], number> = { link_stopped: 0, tab_stopped: 1, name_unmapped: 2, not_project_member: 3, roles_conflict: 4, rows_held: 5 }
  const tabOf = (a: StationAlert): string => ('tab' in a ? a.tab : s.link.wholeFile)
  const groups = new Map<string, Problem[]>()
  for (const p of [...problems].sort((x, y) => order[x.alert.kind] - order[y.alert.kind] || x.firstSeen.localeCompare(y.firstSeen))) {
    const tab = tabOf(p.alert)
    groups.set(tab, [...(groups.get(tab) ?? []), p])
  }
  return [...groups].sort(([a], [b]) => (a === s.link.wholeFile ? -1 : b === s.link.wholeFile ? 1 : a.localeCompare(b, 'ar'))).map(([tab, items]) => ({ tab, items }))
}

function ProblemItem({ problem }: { problem: Problem }) {
  const a = problem.alert
  const rowNumbers = a.kind === 'rows_held' || a.kind === 'name_unmapped' ? a.rowNumbers : undefined
  return (
    <li className="flex flex-col gap-2 border-b border-border py-4 first:pt-0 last:border-0 last:pb-0">
      <p className="font-semibold text-foreground">{problemTitle(a)}</p>
      <p className="text-foreground">{problemDetail(a)}</p>
      {rowNumbers && rowNumbers.length > 0 ? (
        <p className="flex flex-wrap items-center gap-1 text-sm">
          <span className="text-muted-foreground">{rowNumbers.length === 1 ? s.link.row : s.link.rows}</span>
          {rowNumbers.map((n) => (
            <Badge key={n} variant="outline" className="tabular-nums">
              <bdi>{formatNumber(n)}</bdi>
            </Badge>
          ))}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {s.link.since(problem.firstSeen)}
        {problem.emailedAt ? ` · ${s.link.emailed}` : ''}
      </p>
      {a.kind === 'name_unmapped' ? (
        <div>
          <LinkButton href={`/names?name=${encodeURIComponent(a.name)}`} size="sm" variant="outline">
            {s.alert.linkName}
          </LinkButton>
        </div>
      ) : null}
    </li>
  )
}

function problemTitle(a: StationAlert): string {
  switch (a.kind) {
    case 'name_unmapped':
      return s.problem.nameUnmapped(a.name)
    case 'not_project_member':
      return s.problem.notMember(a.personName)
    case 'roles_conflict':
      return s.problem.rolesConflict(a.role)
    case 'rows_held':
      return s.problem.held[a.code] ?? s.problem.heldDefault
    case 'tab_stopped':
      return s.problem.tabStopped
    case 'link_stopped':
      return s.problem.linkStopped
  }
}

function problemDetail(a: StationAlert): string {
  switch (a.kind) {
    case 'name_unmapped':
      return s.problem.nameUnmappedDetail(a.role, a.rows)
    case 'not_project_member':
      return s.problem.notMemberDetail(a.projectName, a.rows)
    case 'roles_conflict':
      return s.problem.rolesConflictDetail(a.names)
    default:
      return a.reason
  }
}

function RolesTabEditor({ id, value, act, busy }: { id: string; value: string; act: Act; busy: boolean }) {
  const [tab, setTab] = useState(value)
  return (
    <Field className="border-t border-border pt-4">
      <Label htmlFor="roles-tab-edit">{s.link.rolesTab}</Label>
      <div className="flex flex-wrap gap-2">
        <Input id="roles-tab-edit" className="max-w-80" value={tab} onChange={(e) => setTab(e.target.value)} />
        <Button variant="outline" disabled={busy || tab.trim() === '' || tab === value} onClick={() => void act(() => stationApi.updateLink(id, { rolesTab: tab.trim() }), s.link.saved)}>
          {s.link.save}
        </Button>
      </div>
    </Field>
  )
}

// --- مطابقة الأسماء ------------------------------------------------------------------------

export function NamesScreen({ user, focusName, suggest }: { user: CurrentUser | null; focusName?: string; suggest?: number }) {
  const [load, reload] = useLoad((signal) => stationApi.names(signal), [])
  const isAdmin = user?.role === 'admin'
  return (
    <Layout section="names" screen="station-names">
      <PageHeader title={s.names.title} description={s.names.lead} />
      {load.kind === 'loading' ? <Loading text={s.names.loading} /> : null}
      {load.kind === 'error' ? <Failed message={load.message} retry={reload} /> : null}
      {load.kind === 'ready' ? <NamesBody data={load.data} isAdmin={isAdmin} reload={reload} focusName={focusName} suggest={suggest} /> : null}
    </Layout>
  )
}

function NamesBody({ data, isAdmin, reload, focusName, suggest }: { data: NamesResponse; isAdmin: boolean; reload: () => void; focusName?: string; suggest?: number }) {
  const people = [...data.people].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
  const personName = new Map(people.map((p) => [p.id, p.name]))
  const unmapped = new Map<string, NamesResponse['unmapped'][number]>()
  for (const u of data.unmapped) if (!unmapped.has(u.name)) unmapped.set(u.name, u)
  // A name opened from an email that is not (or no longer) in the open list.
  const extra = focusName && !unmapped.has(focusName) && !data.names.some((n) => n.name === focusName) ? [focusName] : []
  return (
    <>
      <Section title={s.names.unmapped} testId="names-unmapped">
        {unmapped.size + extra.length === 0 ? <p className="text-muted-foreground">{s.names.noUnmapped}</p> : null}
        <div className="flex flex-col">
          {[...unmapped.values()].map((u) => (
            <NameRow
              key={u.name}
              name={u.name}
              hint={s.names.where(u)}
              suggestion={u.suggestion ? s.names.suggestion(u.suggestion.personName, u.suggestion.previousName) : undefined}
              initial={u.name === focusName && suggest ? String(suggest) : u.suggestion ? String(u.suggestion.bcPersonId) : ''}
              people={people}
              isAdmin={isAdmin}
              focus={u.name === focusName}
              onSaved={reload}
            />
          ))}
          {extra.map((name) => (
            <NameRow key={name} name={name} initial={suggest ? String(suggest) : ''} people={people} isAdmin={isAdmin} focus onSaved={reload} />
          ))}
        </div>
      </Section>
      <Section title={s.names.mapped}>
        {data.names.length === 0 ? <p className="text-muted-foreground">{s.names.noMapped}</p> : null}
        {data.names.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{s.names.name}</TableHead>
                <TableHead scope="col">{s.names.person}</TableHead>
                <TableHead scope="col">{s.names.source}</TableHead>
                {isAdmin ? (
                  <TableHead scope="col">
                    <span className="sr-only">{s.names.remove}</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.names.map((n) => (
                <TableRow key={n.name}>
                  <TableCell>
                    <strong className="font-semibold">
                      <bdi>{n.name}</bdi>
                    </strong>
                  </TableCell>
                  <TableCell>
                    <bdi>{personName.get(n.bc_person_id) ?? n.bc_person_id}</bdi>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">{n.source === 'auto' ? s.names.auto : s.names.manual}</Badge>
                  </TableCell>
                  {isAdmin ? (
                    <TableCell>
                      <UnmapButton name={n.name} onDone={reload} />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </Section>
    </>
  )
}

function UnmapButton({ name, onDone }: { name: string; onDone: () => void }) {
  const [status, setStatus] = useState<{ kind: 'idle' | 'removing' } | { kind: 'error'; message: string }>({ kind: 'idle' })
  const remove = async () => {
    const ok = await confirmDialog({ title: s.names.remove, description: s.names.removeBody(name), confirmLabel: s.names.remove, destructive: true })
    if (!ok) return
    setStatus({ kind: 'removing' })
    try {
      await stationApi.deleteName(name)
      onDone()
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error) })
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="ghost" data-name={name} disabled={status.kind === 'removing'} onClick={() => void remove()}>
        {status.kind === 'removing' ? <Spinner /> : <Unlink aria-hidden="true" />}
        {status.kind === 'removing' ? s.names.removing : s.names.remove}
      </Button>
      {status.kind === 'error' ? <FieldMessage tone="error">{status.message}</FieldMessage> : null}
    </div>
  )
}

function NameRow({
  name,
  hint,
  suggestion,
  initial,
  people,
  isAdmin,
  focus,
  onSaved,
}: {
  name: string
  hint?: string
  suggestion?: string
  initial: string
  people: { id: number; name: string }[]
  isAdmin: boolean
  focus?: boolean
  onSaved: () => void
}) {
  const [value, setValue] = useState(initial)
  const [status, setStatus] = useState<{ kind: 'idle' | 'saving' | 'saved' } | { kind: 'error'; message: string }>({ kind: 'idle' })
  const id = `name-${encodeURIComponent(name)}`
  useEffect(() => {
    if (focus) document.getElementById(id)?.scrollIntoView({ block: 'center' })
  }, [focus, id])
  const save = async () => {
    setStatus({ kind: 'saving' })
    try {
      await stationApi.putName(name, Number(value))
      setStatus({ kind: 'saved' })
      onSaved()
    } catch (error) {
      setStatus({ kind: 'error', message: errorMessage(error) })
    }
  }
  return (
    <div className={focus ? '-mx-3 flex flex-col gap-3 rounded-md bg-accent px-3 py-4 text-accent-foreground' : 'flex flex-col gap-3 border-b border-border py-4 last:border-0'} data-name={name}>
      <div className="flex flex-col gap-1">
        <strong className="font-semibold">
          <bdi>{name}</bdi>
        </strong>
        {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
        {suggestion ? <span className="text-sm">{suggestion}</span> : null}
      </div>
      {isAdmin ? (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="sr-only">
            {s.names.choose}
          </label>
          <Select id={id} wrapperClassName="max-w-80" value={value} onChange={(e) => setValue(e.target.value)} disabled={status.kind === 'saving'}>
            <option value="">{s.names.choose}</option>
            {people.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name}
              </option>
            ))}
          </Select>
          <Button disabled={value === '' || status.kind === 'saving'} onClick={() => void save()}>
            {status.kind === 'saving' ? <Spinner /> : null}
            {s.names.save}
          </Button>
          {status.kind === 'saved' ? <FieldMessage tone="success">{s.names.saved}</FieldMessage> : null}
          {status.kind === 'error' ? <FieldMessage tone="error">{status.message}</FieldMessage> : null}
        </div>
      ) : null}
    </div>
  )
}
