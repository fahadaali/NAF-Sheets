import { useEffect, useState } from 'react'
import { CircleAlert, CircleSlash, SearchX, ShieldX } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/registry/naf/ui/button'
import { Layout } from '../components/Layout'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { useDocumentTitle } from '../lib/use-document-title'
import { t } from '../strings'

/** naf-terms.md §١٠ «منع الدخول إلى منصة»: four reasons, each with its icon. */
const DENIED_ICON: Record<string, LucideIcon> = {
  inactive: CircleSlash,
  not_member: ShieldX,
  bad_state: CircleAlert,
  auth_failed: CircleAlert,
}

/**
 * naf-auth sends document navigations it refuses to `/denied?r=<reason>`. No
 * session, so no shell: the reason alone, and the way to every platform.
 */
export function DeniedScreen({ reason }: { reason: string }) {
  useDocumentTitle(null)
  const text = t.denied.reasons[reason] ?? t.denied.reasons.auth_failed
  const Icon = DENIED_ICON[reason] ?? CircleAlert
  // «كل المنصات» leads to the hub, AUTH_ISSUER, read from the server (/auth/hub needs no session).
  const [home, setHome] = useState<string | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/auth/hub', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: unknown) => {
        const value = typeof body === 'object' && body !== null ? (body as { home?: unknown }).home : null
        if (typeof value === 'string' && value.startsWith('https://')) setHome(value)
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [])
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-background p-4" data-screen="denied">
      <div className="flex max-w-dialog-narrow flex-col items-center gap-4 rounded-lg bg-card p-8 text-center shadow-sm">
        <Icon size={32} className={reason === 'inactive' ? 'text-muted-foreground' : 'text-destructive'} aria-hidden="true" />
        <h1 className="text-2xl font-semibold text-foreground">{t.denied.title}</h1>
        <p className="text-muted-foreground">{text}</p>
        {home ? (
          <Button asChild variant="outline">
            <a href={home}>{t.denied.home}</a>
          </Button>
        ) : null}
      </div>
    </main>
  )
}

export function NotFoundScreen() {
  return (
    <Layout section={null} screen="not-found">
      <EmptyState icon={SearchX} title={t.notFound.title} body={t.notFound.body}>
        <Button asChild>
          <Link href="/">{t.notFound.home}</Link>
        </Button>
      </EmptyState>
    </Layout>
  )
}
