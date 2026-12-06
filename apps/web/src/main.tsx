import { createRoot } from 'react-dom/client'
// The registry's theme, font (IBM Plex Sans Arabic, self-hosted), currency and shell styles.
import './styles/globals.css'
import { CircleAlert } from 'lucide-react'
import { Button } from '@/registry/naf/ui/button'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { t } from './strings'

const root = document.getElementById('root')
if (!root) throw new Error('#root is missing from index.html')

// A render failure anywhere shows an Arabic message with a way out, never a blank page.
const crashed = (
  <main id="main" className="flex min-h-dvh items-center justify-center bg-background p-4" data-screen="crash">
    <section className="flex max-w-dialog-narrow flex-col items-center gap-4 rounded-lg bg-card p-8 text-center shadow-sm" role="alert">
      <CircleAlert size={32} className="text-destructive" aria-hidden="true" />
      <h1 className="text-2xl font-semibold text-foreground">{t.crash.title}</h1>
      <p className="text-muted-foreground">{t.crash.body}</p>
      <Button onClick={() => window.location.reload()}>{t.crash.reload}</Button>
    </section>
  </main>
)

createRoot(root).render(
  <ErrorBoundary fallback={crashed}>
    <App />
  </ErrorBoundary>,
)
