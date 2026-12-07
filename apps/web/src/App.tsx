import { useEffect, useState } from 'react'
import type { CurrentUser } from '@naf-sheets/shared'
import { ShellProvider } from './components/Layout'
import { api } from './lib/api'
import { useRoute } from './lib/router'
import { DeniedScreen, NotFoundScreen } from './screens/MessageScreens'
import { MembersScreen } from './screens/MembersScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { LinkScreen, LinksScreen, NamesScreen, NewLinkScreen } from './station/screens'

/**
 * The signed-in user, for the account menu and for hiding actions a reader
 * cannot take. `settled` turns true once /api/me answered or failed.
 */
function useCurrentUser(enabled: boolean): { user: CurrentUser | null; settled: boolean } {
  const [state, setState] = useState<{ user: CurrentUser | null; settled: boolean }>({ user: null, settled: false })
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    // A 401 redirects to sign-in inside the client; any other failure only
    // means the name is not shown: every screen still works, and the API
    // enforces permissions on its own.
    api.me(controller.signal).then(
      (res) => setState({ user: res.user, settled: true }),
      () => {
        if (!controller.signal.aborted) setState({ user: null, settled: true })
      },
    )
    return () => controller.abort()
  }, [enabled])
  return state
}

export function App() {
  const route = useRoute()
  const { user, settled } = useCurrentUser(route.name !== 'denied')

  // naf-auth's refusal page: no session, so no shell to draw.
  if (route.name === 'denied') return <DeniedScreen reason={route.reason} />

  return (
    <ShellProvider user={user}>
      {(() => {
        switch (route.name) {
          case 'stationLinks':
            return <LinksScreen user={user} />
          case 'stationNew':
            return <NewLinkScreen user={user} />
          case 'stationLink':
            return <LinkScreen key={route.id} user={user} id={route.id} />
          case 'stationNames':
            return <NamesScreen user={user} focusName={route.focusName} suggest={route.suggest} />
          case 'settings':
            return <SettingsScreen user={user} />
          case 'members':
            return <MembersScreen user={user} userSettled={settled} />
          case 'notFound':
            return <NotFoundScreen />
        }
      })()}
    </ShellProvider>
  )
}
