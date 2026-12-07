// A screen's empty, waiting or refused state: an icon, a sentence from
// naf-terms.md, and the way forward. Tokens only.

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/registry/naf/lib/utils'

export function EmptyState({ icon: Icon, title, body, spin, children, testId }: { icon: LucideIcon; title?: string; body?: ReactNode; spin?: boolean; children?: ReactNode; testId?: string }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-lg bg-card px-6 py-12 text-center" role={spin ? 'status' : undefined} data-testid={testId}>
      <Icon size={32} className={cn('text-muted-foreground', spin && 'animate-spin')} aria-hidden="true" />
      {title ? <h2 className="text-xl font-semibold text-foreground">{title}</h2> : null}
      {body ? <p className="max-w-prose text-muted-foreground">{body}</p> : null}
      {children}
    </section>
  )
}
