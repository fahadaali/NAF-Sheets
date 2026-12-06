// «المستخدمون والصلاحيات» (spec §3, §12.1 item 8; naf-terms.md §١٠ «أعضاء المنصة»).
// GET /api/admin/members, PUT /api/admin/members/:userId.
//
// naf-auth creates every member as «مستخدم (اطّلاع)» at their first sign-in; an
// admin changes the role and grants or revokes access here. The API refuses an
// admin's change to themselves and any change that would leave no active
// admin; the screen explains both next to the controls it disables.

import { useEffect, useState } from 'react'
import { CircleCheck, CircleSlash, RefreshCw, RotateCcw, UserX, Users } from 'lucide-react'
import type { CurrentUser, PlatformMember, PlatformRole, UpdatePlatformMemberResponse } from '@naf-sheets/shared'
import { formatDateTime } from '@/registry/naf/lib/format'
import { Badge } from '@/registry/naf/ui/badge'
import { Button } from '@/registry/naf/ui/button'
import { confirmDialog } from '@/registry/naf/ui/dialogs'
import { FieldMessage } from '@/registry/naf/ui/field'
import { PageHeader } from '@/registry/naf/ui/page-header'
import { Select } from '@/registry/naf/ui/select'
import { Spinner } from '@/registry/naf/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/registry/naf/ui/table'
import { EmptyState } from '../components/EmptyState'
import { Layout, useNotify } from '../components/Layout'
import { Failed, Loading, Note, Section, Status } from '../components/ui'
import { api, errorMessage, isAbortError } from '../lib/api'
import { lastSeenDay, memberLock } from '../lib/members'
import { t } from '../strings'

type Load = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; members: PlatformMember[] }
type Change = 'role' | 'revoke' | 'grant'
/** A change that reached the platform but not the hub: kept on screen (naf-terms.md «رسائل الصلاحية»). */
type Report = { change: Change; report: UpdatePlatformMemberResponse['nafIdReport'] }

const ROLES: PlatformRole[] = ['admin', 'editor', 'viewer']

export function MembersScreen({ user, userSettled }: { user: CurrentUser | null; userSettled: boolean }) {
  return (
    <Layout section="members" screen="members">
      <PageHeader title={t.members.title} description={t.members.description} />
      {!userSettled ? <Loading text={t.adminOnly.loading} /> : user?.role === 'admin' ? <Members selfId={user.id} /> : <Note tone="warning" testId="admin-only">{t.adminOnly.title}</Note>}
    </Layout>
  )
}

function displayName(m: PlatformMember): string {
  return m.name || t.members.unnamed
}

function Members({ selfId }: { selfId: string }) {
  const [load, setLoad] = useState<Load>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [report, setReport] = useState<Report | null>(null)
  const notify = useNotify()

  useEffect(() => {
    const controller = new AbortController()
    setLoad((prev) => (prev.kind === 'ready' ? prev : { kind: 'loading' }))
    api.listMembers(controller.signal).then(
      (data) => setLoad({ kind: 'ready', members: data.members }),
      (error: unknown) => {
        if (!isAbortError(error)) setLoad({ kind: 'error', message: errorMessage(error) })
      },
    )
    return () => controller.abort()
  }, [attempt])

  if (load.kind === 'loading') return <Loading text={t.members.loading} />
  if (load.kind === 'error') return <Failed message={load.message} retry={() => setAttempt((n) => n + 1)} />

  // What the API stored replaces the row: the list is read again after each change.
  const onChanged = (res: UpdatePlatformMemberResponse, change: Change, text: string) => {
    setLoad((prev) => (prev.kind === 'ready' ? { kind: 'ready', members: prev.members.map((m) => (m.userId === res.member.userId ? res.member : m)) } : prev))
    notify(text, 'success')
    setReport(res.nafIdReport === 'failed' || res.nafIdReport === 'skipped' ? { change, report: res.nafIdReport } : null)
    setAttempt((n) => n + 1)
  }

  return (
    <Section
      title={t.members.listTitle}
      description={t.members.intro}
      actions={
        <Button size="sm" variant="outline" onClick={() => setAttempt((n) => n + 1)} data-testid="members-refresh">
          <RefreshCw aria-hidden="true" />
          {t.members.refresh}
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground" data-testid="members-first-sign-in">
        {t.members.firstSignIn}
      </p>
      <div aria-live="polite" data-testid="members-outcome">
        {report ? <Note tone="warning">{report.report === 'failed' ? t.members.reportFailed[report.change] : t.members.reportSkipped}</Note> : null}
      </div>
      {load.members.length === 0 ? (
        <EmptyState icon={Users} body={t.members.empty} testId="members-empty" />
      ) : (
        <Table data-testid="members-table">
          <caption className="sr-only">{t.members.listTitle}</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{t.members.columns.member}</TableHead>
              <TableHead scope="col">{t.members.columns.email}</TableHead>
              <TableHead scope="col">{t.members.columns.role}</TableHead>
              <TableHead scope="col">{t.members.columns.status}</TableHead>
              <TableHead scope="col">{t.members.columns.lastSeen}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {load.members.map((m) => (
              <MemberRow key={m.userId} member={m} lock={memberLock(m, selfId, load.members)} onChanged={onChanged} />
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  )
}

function MemberRow({ member, lock, onChanged }: { member: PlatformMember; lock: 'self' | 'last_admin' | null; onChanged: (res: UpdatePlatformMemberResponse, change: Change, text: string) => void }) {
  const [role, setRole] = useState<PlatformRole>(member.role)
  const [busy, setBusy] = useState<Change | null>(null)
  const [error, setError] = useState<string | null>(null)
  const name = displayName(member)
  const self = lock === 'self'
  const locked = lock !== null
  const selectId = `member-role-${member.userId}`
  const hintId = `member-hint-${member.userId}`

  // A fresh list from the API replaces the row's value.
  useEffect(() => setRole(member.role), [member.role])

  const save = async (body: { role?: PlatformRole; active?: boolean }, change: Change, text: string) => {
    setBusy(change)
    setError(null)
    try {
      onChanged(await api.updateMember(member.userId, body), change, text)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const revoke = async () => {
    const ok = await confirmDialog({ title: t.members.revokeTitle, description: t.members.revokeBody(name), confirmLabel: t.members.revokeYes, destructive: true })
    if (ok) await save({ active: false }, 'revoke', t.members.revoked)
  }

  const lastSeen = lastSeenDay(member.lastSeenAt)

  return (
    <TableRow data-user-id={member.userId} data-role={member.role} data-active={member.active ? 'true' : 'false'}>
      <TableCell>
        <div className="flex flex-wrap items-center gap-2">
          <bdi className="font-semibold text-foreground">{name}</bdi>
          {self ? <Badge variant="info">{t.members.you}</Badge> : null}
        </div>
      </TableCell>
      <TableCell>{member.email ? <bdi>{member.email}</bdi> : <span className="text-muted-foreground">—</span>}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={selectId} className="sr-only">
              {t.members.roleLabel(name)}
            </label>
            <Select
              id={selectId}
              size="sm"
              wrapperClassName="w-auto"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as PlatformRole)
                setError(null)
              }}
              disabled={busy !== null || locked}
              aria-describedby={locked ? hintId : undefined}
              data-testid="member-role"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t.members.roles[r]}
                </option>
              ))}
            </Select>
            {locked ? null : (
              <Button size="sm" variant="outline" onClick={() => void save({ role }, 'role', t.members.savedRole(t.members.roles[role] ?? role))} disabled={busy !== null || role === member.role} data-testid="member-save-role">
                {busy === 'role' ? <Spinner /> : null}
                {t.members.saveRole}
              </Button>
            )}
          </div>
          {locked ? (
            <p id={hintId} className="text-sm text-muted-foreground" data-testid={self ? 'member-self-hint' : 'member-last-admin-hint'}>
              {self ? t.members.selfHint : t.members.lastAdminHint}
            </p>
          ) : null}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col items-start gap-2">
          {member.active ? (
            <Status icon={CircleCheck} variant="success" testId="member-status">
              {t.members.status.active}
            </Status>
          ) : (
            <Status icon={CircleSlash} variant="default" testId="member-status">
              {t.members.status.suspended}
            </Status>
          )}
          {locked ? null : member.active ? (
            <Button size="sm" variant="ghost" onClick={() => void revoke()} disabled={busy !== null} data-testid="member-suspend">
              {busy === 'revoke' ? <Spinner /> : <UserX aria-hidden="true" />}
              {t.members.revoke}
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => void save({ active: true }, 'grant', t.members.granted)} disabled={busy !== null} data-testid="member-reactivate">
              {busy === 'grant' ? <Spinner /> : <RotateCcw aria-hidden="true" />}
              {t.members.grant}
            </Button>
          )}
          {error ? (
            <FieldMessage tone="error" data-testid="member-error">
              {error}
            </FieldMessage>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {lastSeen && member.lastSeenAt ? (
          <bdi className="tabular-nums" title={formatDateTime(member.lastSeenAt)}>
            {lastSeen}
          </bdi>
        ) : (
          <span className="text-muted-foreground">{t.members.never}</span>
        )}
      </TableCell>
    </TableRow>
  )
}
