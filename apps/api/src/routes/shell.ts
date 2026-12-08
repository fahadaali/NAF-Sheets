// The shell's data from naf-id, server to server (docs/naf-rail.md,
// docs/naf-appearance.md):
//
//   GET /api/shell        the rail's platforms and the reader's appearance
//                         (the account's, read from the hub; the token's
//                         `appearance` claim when the hub cannot be reached —
//                         a snapshot from sign-in that the account overrides)
//   PUT /api/shell/theme  the reader's light/dark/system choice, written to the account
//
// Both hub calls carry `Authorization: Basic base64(PLATFORM_ID:AUTH_CLIENT_SECRET)`:
// "the platform's own secret, the one it already uses with the hub. No second
// secret" (docs/naf-rail.md). A hub that cannot be reached never fails the page:
// the shell draws without it.

import { Hono } from 'hono'
import type { ShellPlatform, ShellResponse, ThemeChoice, ThemeResponse } from '@naf-sheets/shared'
import type { AppEnv } from '../auth'
import type { Env } from '../env'
import { ApiFailure } from '../errors'
import { callerOf, isPlainObject, readJson } from '../request'

export type HubFetch = (input: string, init?: RequestInit) => Promise<Response>

const THEMES: readonly ThemeChoice[] = ['system', 'light', 'dark']
const HUB_TIMEOUT_MS = 4000

function hubAuth(env: Env): string | null {
  const id = env.PLATFORM_ID?.trim()
  const secret = env.AUTH_CLIENT_SECRET?.trim()
  if (!id || !secret) return null
  return `Basic ${btoa(`${id}:${secret}`)}`
}

async function hubJson(env: Env, hubFetch: HubFetch, path: string, init: RequestInit = {}): Promise<unknown> {
  const auth = hubAuth(env)
  if (!auth || !env.AUTH_ISSUER) return null
  try {
    const res = await hubFetch(`${env.AUTH_ISSUER}${path}`, {
      ...init,
      headers: { ...(init.headers as Record<string, string> | undefined), authorization: auth, accept: 'application/json' },
      signal: AbortSignal.timeout(HUB_TIMEOUT_MS),
    })
    if (!res.ok) {
      console.warn(`hub ${path.split('?')[0]}: ${res.status}`)
      return null
    }
    return await res.json<unknown>()
  } catch (error) {
    console.warn(`hub ${path.split('?')[0]}: ${error instanceof Error ? error.name : 'error'}`)
    return null
  }
}

/** The record inside naf-id's reply: `GET /api/appearance` answers `{ appearance: { theme, glass, … } }`, not the bare record. */
function recordOf(body: unknown): Record<string, unknown> | null {
  return isPlainObject(body) && isPlainObject(body.appearance) ? body.appearance : null
}

function platformsOf(body: unknown): ShellPlatform[] | null {
  if (!isPlainObject(body) || !Array.isArray(body.platforms)) return null
  return body.platforms.filter(
    (p): p is ShellPlatform => isPlainObject(p) && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.href === 'string' && (p.icon == null || typeof p.icon === 'string'),
  )
}

export function shellRoutes(options: { hubFetch?: HubFetch } = {}): Hono<AppEnv> {
  const hubFetch: HubFetch = options.hubFetch ?? ((input, init) => fetch(input, init))
  const routes = new Hono<AppEnv>()

  routes.get('/', async (c) => {
    const caller = callerOf(c)
    const sub = encodeURIComponent(caller.id)
    const [rail, appearance] = await Promise.all([
      hubJson(c.env, hubFetch, `/api/rail?sub=${sub}`),
      hubJson(c.env, hubFetch, `/api/appearance?sub=${sub}`),
    ])
    const fromToken = c.get('claims')?.appearance
    return c.json<ShellResponse>({
      platformId: c.env.PLATFORM_ID,
      home: c.env.AUTH_ISSUER,
      platforms: platformsOf(rail),
      // The account only. The token claim is a snapshot from sign-in: given as `appearance` it would override a mode
      // the reader chose later, so it travels apart as `snapshot` (naf-appearance.md, applySnapshotAppearance).
      appearance: recordOf(appearance),
      snapshot: isPlainObject(fromToken) ? fromToken : null,
    })
  })

  routes.put('/theme', async (c) => {
    const caller = callerOf(c)
    const body = await readJson(c)
    const theme = isPlainObject(body) ? body.theme : undefined
    if (typeof theme !== 'string' || !THEMES.includes(theme as ThemeChoice)) throw new ApiFailure(400, 'invalid_theme')
    const res = await hubJson(c.env, hubFetch, '/api/appearance', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sub: caller.id, theme }),
    })
    return c.json<ThemeResponse>({ saved: res !== null })
  })

  return routes
}
