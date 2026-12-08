// The NAF 2.0 shell, assembled from the registry (CLAUDE.md §4): the platform
// rail, the section panel, the header with the breadcrumb and the account
// menu, and the workspace. The platform passes its data; the components own
// the order and every dimension.
//
// The rail's platforms and the reader's appearance come from naf-id through
// this platform's server (GET /api/shell; docs/naf-rail.md,
// docs/naf-appearance.md). There are no notifications here, so no bell.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link2, Plus, Settings, Sheet, UserRoundCheck, Users } from 'lucide-react'
import type { CurrentUser, ShellResponse } from '@naf-sheets/shared'
import { NafLogo } from '@/registry/naf/brand/naf-logo'
import {
  applySnapshotAppearance,
  commitTheme,
  DEFAULT_APPEARANCE,
  flushPendingTheme,
  readCachedAppearance,
  syncAccountAppearance,
  type AppearancePrefs,
  type ThemeChoice,
} from '@/registry/naf/lib/appearance'
import { AccountMenu, AppContent, AppHeader, AppMain, AppShell, Breadcrumbs, HeaderEnd, HeaderStart, MenuButton, Page, PanelToggle, Rail, RailItem, ShellBackdrop, type PageWidth } from '@/registry/naf/ui/app-shell'
import { DialogHost } from '@/registry/naf/ui/dialogs'
import { PanelRecord } from '@/registry/naf/ui/panel-records'
import { SectionPanel, type PanelItem } from '@/registry/naf/ui/section-panel'
import { useNotice, type NoticeTone } from '@/registry/naf/ui/notice'
import { api } from '../lib/api'
import { Link, navigate } from '../lib/router'
import { useDocumentTitle } from '../lib/use-document-title'
import { stationApi, type LinkSummary } from '../station/api'
import { s } from '../station/strings'
import { t } from '../strings'

export type Section = 'links' | 'names' | 'members' | 'settings'

const SECTION_LABEL: Record<Section, string> = {
  links: t.nav.links,
  names: t.nav.names,
  members: t.nav.members,
  settings: t.nav.settings,
}

interface ShellState {
  user: CurrentUser | null
  shell: ShellResponse | null
  links: LinkSummary[] | null
  /** Re-reads the linked files for the panel's record list (after a link is created or removed). */
  reloadLinks: () => void
  prefs: AppearancePrefs
  setTheme: (theme: ThemeChoice) => void
  notify: (text: ReactNode, tone: NoticeTone) => void
}

const ShellContext = createContext<ShellState | null>(null)

export function useShellState(): ShellState {
  const value = useContext(ShellContext)
  if (!value) throw new Error('useShellState outside ShellProvider')
  return value
}

/** A transient message («تم الحفظ») through naf-notice, from any screen. */
export function useNotify(): ShellState['notify'] {
  return useShellState().notify
}

/** Writes the mode to the account; true only when naf-id confirmed it (`saved`), so a refusal is retried, not swallowed. */
const writeTheme = (theme: ThemeChoice): Promise<boolean> =>
  api.setTheme(theme).then(
    (res) => res.saved,
    () => false,
  )

/**
 * Loads the shell once per visit, applies the reader's appearance from the
 * account, and re-reads it when the reader comes back to the page — a mode
 * changed on another platform shows here too (docs/naf-appearance.md).
 */
export function ShellProvider({ user, children }: { user: CurrentUser | null; children: ReactNode }) {
  const [shell, setShell] = useState<ShellResponse | null>(null)
  const [prefs, setPrefs] = useState<AppearancePrefs>(() => (typeof window === 'undefined' ? DEFAULT_APPEARANCE : readCachedAppearance()))
  const prefsRef = useRef(prefs)
  prefsRef.current = prefs
  const [links, setLinks] = useState<LinkSummary[] | null>(null)
  const [linksAttempt, setLinksAttempt] = useState(0)
  const { show, view } = useNotice()

  const load = useCallback((signal?: AbortSignal) => {
    api.shell(signal).then(
      (res) => {
        setShell(res)
        // The account first (a choice not yet saved there stays applied and is sent again); the sign-in token's
        // snapshot only for a browser with no saved appearance.
        const next = syncAccountAppearance(res.appearance, writeTheme) ?? applySnapshotAppearance(res.snapshot)
        if (next) setPrefs(next)
        else void flushPendingTheme(writeTheme)
      },
      () => undefined,
    )
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      controller.abort()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  useEffect(() => {
    const controller = new AbortController()
    stationApi.links(controller.signal).then(
      (res) => setLinks(res.links),
      () => undefined,
    )
    return () => controller.abort()
  }, [linksAttempt])

  const setTheme = useCallback((theme: ThemeChoice) => {
    // Applied at once, then written to the account. Until the account confirms
    // it, the choice stays pending in the browser and wins over a read of the
    // old value (commitTheme, naf-appearance.md).
    setPrefs(commitTheme(prefsRef.current, theme, writeTheme))
  }, [])

  const value = useMemo<ShellState>(
    () => ({ user, shell, links, reloadLinks: () => setLinksAttempt((n) => n + 1), prefs, setTheme, notify: show }),
    [user, shell, links, prefs, setTheme, show],
  )
  return (
    <ShellContext.Provider value={value}>
      {children}
      <DialogHost />
      {view}
    </ShellContext.Provider>
  )
}

function signOut(): void {
  // naf-auth signs out on POST /auth/logout and answers with the way back to naf-id.
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = '/auth/logout'
  document.body.append(form)
  form.submit()
}

/** The platform's panel: name, primary action, sections, «النظام», and the linked files. */
function Panel({ section, linkId }: { section: Section | null; linkId?: string }) {
  const { user, links } = useShellState()
  const isAdmin = user?.role === 'admin'
  const item = (key: Section, href: string, icon: PanelItem['icon']): PanelItem => ({ key, label: SECTION_LABEL[key], icon, href, active: section === key && !linkId })
  const system: PanelItem[] = [...(isAdmin ? [item('members', '/admin/members', Users)] : []), item('settings', '/settings', Settings)]
  return (
    <SectionPanel
      title={t.shortName}
      subtitle={t.tagline}
      primaryAction={isAdmin ? { label: s.links.add, icon: Plus, onClick: () => navigate('/links/new') } : undefined}
      sections={[item('links', '/', Link2), item('names', '/names', UserRoundCheck)]}
      groups={{ system }}
      renderLink={(panelItem, props) => (
        <Link href={panelItem.href ?? '/'} className={props.className} aria-current={props['aria-current']}>
          {props.children}
        </Link>
      )}
      records={
        links && links.length > 0
          ? {
              label: t.nav.records,
              // One list with no day headings: a linked file is not a dated record.
              children: links.map((l) => (
                <PanelRecord key={l.id} icon={Sheet} title={l.title} active={l.id === linkId} onSelect={() => navigate(`/links/${encodeURIComponent(l.id)}`)} />
              )),
            }
          : undefined
      }
    />
  )
}

/**
 * One screen inside the shell. The browser tab reads «‹القسم› · ‹الاسم الكامل›»
 * and the breadcrumb «‹المنصة› › ‹القسم›» (naf-terms.md §١٢); a screen with no
 * section carries the full name alone.
 */
export function Layout({
  section,
  linkId,
  width = 'default',
  screen,
  children,
}: {
  section: Section | null
  /** The open linked file, marked in the panel's record list. */
  linkId?: string
  width?: PageWidth
  /** `data-screen`, for tests. */
  screen: string
  children: ReactNode
}) {
  const { user, shell, prefs, setTheme } = useShellState()
  useDocumentTitle(section ? SECTION_LABEL[section] : null)
  const role = user ? t.members.roles[user.role] : undefined
  return (
    <AppShell>
      <Rail homeHref={shell?.home ?? null} platforms={shell?.platforms ?? []} currentId={shell?.platformId} mark={<NafLogo variant="mark" onSurface="deep" className="h-8" />}>
        <RailItem
          href="/settings"
          label={t.nav.settings}
          current={section === 'settings'}
          icon={<Settings size={24} aria-hidden="true" />}
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
            e.preventDefault()
            navigate('/settings')
          }}
        />
      </Rail>
      <Panel section={section} linkId={linkId} />
      <AppMain>
        <AppHeader>
          <HeaderStart>
            <MenuButton />
            <PanelToggle />
            <Breadcrumbs items={section ? [{ label: t.shortName, href: '/' }, { label: SECTION_LABEL[section] }] : [{ label: t.shortName }]} />
          </HeaderStart>
          <HeaderEnd>
            <AccountMenu name={user?.name ?? null} email={user?.email ?? undefined} role={role} avatarUrl={user?.picture ?? undefined} theme={prefs.theme} onThemeChange={setTheme} onLogout={signOut} />
          </HeaderEnd>
        </AppHeader>
        <AppContent data-screen={screen}>
          <Page width={width} className="flex flex-col gap-6">
            {children}
          </Page>
        </AppContent>
      </AppMain>
      <ShellBackdrop />
    </AppShell>
  )
}
