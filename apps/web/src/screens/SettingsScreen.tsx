// «الإعدادات»: the station's readiness (sync account, Google, email, schedule).
// The Basecamp sync account is connected here, in the readiness card
// (docs/station-plan.md §5). «المستخدمون والصلاحيات» is its own section under
// «النظام»; the appearance lives in the reader's account in naf-id.

import type { CurrentUser } from '@naf-sheets/shared'
import { PageHeader } from '@/registry/naf/ui/page-header'
import { Layout } from '../components/Layout'
import { SetupCard } from '../station/screens'
import { t } from '../strings'

export function SettingsScreen({ user }: { user: CurrentUser | null }) {
  return (
    <Layout section="settings" screen="settings" width="narrow">
      <PageHeader title={t.settings.title} />
      <SetupCard isAdmin={user?.role === 'admin'} />
    </Layout>
  )
}
