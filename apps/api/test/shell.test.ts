import { env } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import type { Env } from '../src/env'
import type { HubFetch } from '../src/routes/shell'
import { createApp } from '../src/app'
import { call, isArabic, json, seedMember, testApp, testAuth } from './helpers'

const withSecret = { ...(env as Env), AUTH_CLIENT_SECRET: 'platform-secret' } as Env

/** A fake naf-id: records each request, answers from `routes`. */
function fakeHub(routes: Record<string, (req: { url: string; init?: RequestInit }) => Response | Promise<Response>>) {
  const seen: { url: string; init?: RequestInit }[] = []
  const hubFetch: HubFetch = async (url, init) => {
    seen.push({ url, init })
    const path = new URL(url).pathname
    const route = routes[`${init?.method ?? 'GET'} ${path}`]
    return route ? route({ url, init }) : new Response('{}', { status: 404 })
  }
  return { hubFetch, seen }
}

describe('GET /api/shell', () => {
  it('returns the rail and the appearance from naf-id, asked server to server with the platform secret', async () => {
    const hub = fakeHub({
      'GET /api/rail': () => Response.json({ platforms: [{ id: 'naf-sheets-test', name: 'أوراق العمل', href: 'https://app.naflaw.sa/go/naf-sheets-test', icon: 'sheet' }, { id: 'x', bad: true }] }),
      'GET /api/appearance': () => Response.json({ appearance: { theme: 'dark', glass: 'medium', backdrop: 'mint', motion: true } }),
    })
    const app = testApp({ hubFetch: hub.hubFetch })
    const member = await seedMember('viewer')
    const res = await call(app, 'GET', '/api/shell', { user: member, env: withSecret })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({
      platformId: 'naf-sheets-test',
      home: 'https://app.naflaw.sa',
      platforms: [{ id: 'naf-sheets-test', name: 'أوراق العمل', href: 'https://app.naflaw.sa/go/naf-sheets-test', icon: 'sheet' }],
      appearance: { theme: 'dark', glass: 'medium', backdrop: 'mint', motion: true },
      snapshot: null,
    })
    expect(hub.seen.map((r) => r.url).sort()).toEqual([
      `https://app.naflaw.sa/api/appearance?sub=${encodeURIComponent(member.id)}`,
      `https://app.naflaw.sa/api/rail?sub=${encodeURIComponent(member.id)}`,
    ])
    for (const r of hub.seen) {
      expect((r.init?.headers as Record<string, string>).authorization).toBe(`Basic ${btoa('naf-sheets-test:platform-secret')}`)
    }
  })

  it('draws without the hub when it refuses or is unreachable', async () => {
    const hub = fakeHub({
      'GET /api/rail': () => new Response('{"error":"invalid_client"}', { status: 401 }),
      'GET /api/appearance': () => {
        throw new TypeError('network')
      },
    })
    const member = await seedMember('admin')
    const res = await call(testApp({ hubFetch: hub.hubFetch }), 'GET', '/api/shell', { user: member, env: withSecret })
    expect(res.status).toBe(200)
    expect(await json(res)).toMatchObject({ platforms: null, appearance: null, home: 'https://app.naflaw.sa' })
  })

  it('never calls the hub without the platform secret', async () => {
    const hub = fakeHub({})
    const member = await seedMember('viewer')
    const res = await call(testApp({ hubFetch: hub.hubFetch }), 'GET', '/api/shell', { user: member, env: { ...(env as Env), AUTH_CLIENT_SECRET: undefined } as Env })
    expect(await json(res)).toMatchObject({ platforms: null, appearance: null })
    expect(hub.seen).toEqual([])
  })

  it('answers 401 without a user', async () => {
    const res = await call(testApp(), 'GET', '/api/shell')
    expect(res.status).toBe(401)
  })
})

describe('PUT /api/shell/theme', () => {
  it('writes the theme alone to the reader account', async () => {
    const hub = fakeHub({ 'PUT /api/appearance': () => Response.json({ theme: 'dark' }) })
    const member = await seedMember('viewer')
    const res = await call(testApp({ hubFetch: hub.hubFetch }), 'PUT', '/api/shell/theme', { user: member, env: withSecret, body: { theme: 'dark' } })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ saved: true })
    expect(hub.seen).toHaveLength(1)
    expect(JSON.parse(String(hub.seen[0]?.init?.body))).toEqual({ sub: member.id, theme: 'dark' })
  })

  it('reports saved: false when the hub refuses, and refuses an unknown theme in Arabic', async () => {
    const hub = fakeHub({ 'PUT /api/appearance': () => new Response('{}', { status: 403 }) })
    const member = await seedMember('viewer')
    const app = testApp({ hubFetch: hub.hubFetch })
    expect(await json(await call(app, 'PUT', '/api/shell/theme', { user: member, env: withSecret, body: { theme: 'light' } }))).toEqual({ saved: false })
    const bad = await call(app, 'PUT', '/api/shell/theme', { user: member, env: withSecret, body: { theme: 'sepia' } })
    expect(bad.status).toBe(400)
    const body = await json(bad)
    expect(body.error).toBe('invalid_request')
    expect(isArabic(body.message)).toBe(true)
  })
})

describe('GET /auth/hub', () => {
  it('gives the hub origin without a session, for «كل المنصات» on /denied', async () => {
    const res = await call(testApp(), 'GET', '/auth/hub')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ home: 'https://app.naflaw.sa' })
  })
})

describe('GET /api/shell — the appearance claim (naf-auth v3.5.0)', () => {
  const withClaims = (claims: Record<string, unknown>): import('../src/auth').AuthMiddleware => async (c, next) => {
    await testAuth(c, async () => {
      c.set('claims', claims)
      await next()
    })
  }

  it('keeps the token claim apart as a snapshot when the hub cannot be reached — never as the account', async () => {
    const hub = fakeHub({})
    const member = await seedMember('viewer')
    const app = createApp({ auth: withClaims({ sub: member.id, appearance: { theme: 'light', glass: 'clear' } }), hubFetch: hub.hubFetch })
    const res = await call(app, 'GET', '/api/shell', { user: member, env: withSecret })
    expect(await json(res)).toMatchObject({ appearance: null, snapshot: { theme: 'light', glass: 'clear' } })
  })

  it('gives the account as `appearance` and the token claim as `snapshot`', async () => {
    const hub = fakeHub({ 'GET /api/appearance': () => Response.json({ appearance: { theme: 'dark' } }) })
    const member = await seedMember('viewer')
    const app = createApp({ auth: withClaims({ sub: member.id, appearance: { theme: 'light' } }), hubFetch: hub.hubFetch })
    expect(await json(await call(app, 'GET', '/api/shell', { user: member, env: withSecret }))).toMatchObject({
      appearance: { theme: 'dark' },
      snapshot: { theme: 'light' },
    })
  })

  it('gives null when neither the hub nor an older token carries it', async () => {
    const member = await seedMember('viewer')
    const app = createApp({ auth: withClaims({ sub: member.id }), hubFetch: fakeHub({}).hubFetch })
    expect(await json(await call(app, 'GET', '/api/shell', { user: member, env: withSecret }))).toMatchObject({ appearance: null, snapshot: null })
  })
})
