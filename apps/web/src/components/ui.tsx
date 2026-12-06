// Small compositions of registry components the screens repeat. Nothing here
// draws its own look: every class is a token from naf-theme.css and every
// icon has its meaning in naf-icons.md.

import type { ReactNode } from 'react'
import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Alert } from '@/registry/naf/ui/alert'
import { Badge } from '@/registry/naf/ui/badge'
import { Button } from '@/registry/naf/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/registry/naf/ui/card'
import { Spinner } from '@/registry/naf/ui/spinner'
import { t } from '../strings'

/** A waiting line with its registered text («جارٍ …»). */
export function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-card p-4 text-muted-foreground" role="status">
      <Spinner />
      <span>{text}</span>
    </div>
  )
}

type Tone = 'info' | 'warning' | 'destructive'
const TONE_ICON: Record<Tone, LucideIcon> = { info: Info, warning: TriangleAlert, destructive: CircleAlert }

/** An inline message on the page: icon and text, never colour alone. */
export function Note({ tone, children, actions, testId }: { tone: Tone; children: ReactNode; actions?: ReactNode; testId?: string }) {
  const Icon = TONE_ICON[tone]
  return (
    <Alert variant={tone} role={tone === 'info' ? 'status' : 'alert'} data-testid={testId}>
      <Icon aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>{children}</div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </Alert>
  )
}

/** A request that failed, with «إعادة المحاولة». */
export function Failed({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Note
      tone="destructive"
      actions={
        <Button size="sm" variant="outline" onClick={retry}>
          {t.common.retry}
        </Button>
      }
    >
      {message}
    </Note>
  )
}

/** A registered status: its label, icon and colour from naf-terms.md and naf-icons.md. */
export function Status({ icon: Icon, variant, children, testId }: { icon: LucideIcon; variant: 'default' | 'success' | 'warning' | 'destructive' | 'info'; children: ReactNode; testId?: string }) {
  return (
    <Badge variant={variant} data-testid={testId}>
      <Icon aria-hidden="true" />
      {children}
    </Badge>
  )
}

/** A titled card inside the workspace (registry Card). */
export function Section({ title, description, children, actions, testId }: { title?: ReactNode; description?: ReactNode; children: ReactNode; actions?: ReactNode; testId?: string }) {
  return (
    <Card asChild data-testid={testId}>
      <section>
        {title || actions ? (
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              {title ? (
                <CardTitle role="heading" aria-level={2}>
                  {title}
                </CardTitle>
              ) : null}
              {description ? <CardDescription>{description}</CardDescription> : null}
            </div>
            {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
          </CardHeader>
        ) : null}
        <CardContent className={title || actions ? 'flex flex-col gap-4' : 'flex flex-col gap-4 pt-6'}>{children}</CardContent>
      </section>
    </Card>
  )
}
