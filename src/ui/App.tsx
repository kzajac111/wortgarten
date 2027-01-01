import { useEffect, useState } from 'preact/hooks'
import { APP_NAME } from '../config'
import { buildSession, pool, type Exercise, type Mode } from '../lib/exercise'
import { dayNumber } from '../lib/srs'
import { didSaveFail, useStore } from '../lib/store'
import { WORDS } from '../lib/words'
import { Home } from './Home'
import { Onboarding } from './Onboarding'
import { Session } from './Session'
import { SettingsPage } from './SettingsPage'
import { Stats } from './Stats'
import { WordsPage } from './WordsPage'

const TABS = [
  ['home', 'Ogród', '🌷'],
  ['words', 'Słówka', '📖'],
  ['stats', 'Postępy', '🌱'],
  ['settings', 'Ustawienia', '⚙️'],
] as const
type Tab = (typeof TABS)[number][0]

export function App() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [session, setSession] = useState<{ mode: Mode; queue: Exercise[]; key: number } | null>(null)

  useEffect(() => {
    if (s.settings.theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = s.settings.theme
  }, [s.settings.theme])
  useEffect(() => scrollTo(0, 0), [tab, session?.key, s.onboarded])

  const start = (mode: Mode) => {
    const queue = buildSession(mode, pool(WORDS, s.settings, s.hidden), s.prog, s.settings, dayNumber())
    setSession(queue.length ? { mode, queue, key: Date.now() } : null)
  }

  if (!s.onboarded) return <Onboarding />
  if (session) return <Session key={session.key} queue={session.queue} onExit={() => setSession(null)} onAgain={() => start(session.mode)} />

  return (
    <div class="shell">
      <nav class="tabs" aria-label="Główna nawigacja">
        <span class="brand">{APP_NAME}</span>
        {TABS.map(([id, name, icon]) => (
          <button key={id} class={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <span aria-hidden="true">{icon}</span>{name}
          </button>
        ))}
      </nav>
      <main>
        {didSaveFail() && <p class="note warn" role="alert">Nie udało się zapisać postępu. Zwolnij miejsce w pamięci przeglądarki lub wyłącz tryb prywatny.</p>}
        {tab === 'home' && <Home onStart={start} />}
        {tab === 'words' && <WordsPage />}
        {tab === 'stats' && <Stats />}
        {tab === 'settings' && <SettingsPage />}
      </main>
    </div>
  )
}
