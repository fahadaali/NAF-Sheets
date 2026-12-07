// Who may do what (spec §3). Authentication is central (naf-id), permissions
// are local: the platform role in `members.role`.
//
//   admin  → creates, changes and removes links; maps names; members
//   viewer → read only (the station has no editing role of its own; the former editor is a viewer, migrations/0018)

import type { PlatformRole } from '@naf-sheets/shared'

export interface Caller {
  id: string
  role: PlatformRole
}
