// The shell's data from naf-id (docs/naf-rail.md, docs/naf-appearance.md):
// the platforms the reader may open, and the reader's appearance record.
// The platform's server asks the hub; the browser never does.

/** A platform in the rail, exactly as naf-id's `GET /api/rail` returns it. */
export interface ShellPlatform {
  id: string
  name: string
  href: string
  icon?: string | null
}

export interface ShellResponse {
  /** This platform's id in naf-id (`PLATFORM_ID`): the rail marks it as current. */
  platformId: string
  /** The hub's origin (`AUTH_ISSUER`): «كل المنصات». */
  home: string
  /** null when the hub could not be reached: the rail shows its ends only. */
  platforms: ShellPlatform[] | null
  /** The reader's appearance record, unparsed (the web app runs it through parseAppearance); null when unreachable. */
  appearance: unknown
}

export type ThemeChoice = 'system' | 'light' | 'dark'

/** PUT /api/shell/theme */
export interface ThemeRequest {
  theme: ThemeChoice
}

/** `saved: false` when the hub refused or could not be reached: the page keeps the choice, the next read restores the account's. */
export interface ThemeResponse {
  saved: boolean
}
