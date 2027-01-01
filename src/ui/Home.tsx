import { suggestLevel, pool, type Mode } from '../lib/exercise'
import { dayNumber } from '../lib/srs'
import { plural, setSettings, streak, update, useStore } from '../lib/store'
import { LEVELS } from '../config'
import { WORDS } from '../lib/words'
import { Garden } from './Garden'

export function Home({ onStart }: { onStart: (m: Mode) => void }) {
  const s = useStore()
  const today = dayNumber()
  const words = pool(WORDS, s.settings, s.hidden)
  const entries = Object.values(s.prog)
  const learned = entries.filter((p) => p.learned).length
  const growing = entries.length - learned
  const due = words.filter((w) => s.prog[w.id]?.due <= today).length
  const hard = words.filter((w) => s.prog[w.id]?.bad > 0 && !s.prog[w.id].learned).length
  const seen = words.filter((w) => s.prog[w.id]).length
  const done = s.days[today]?.[0] ?? 0
  const goal = s.settings.goal
  const days = streak(s.days, today)
  const up = s.snoozeUntil <= today ? suggestLevel(WORDS, s.prog, s.recent, s.settings) : null

  const modes: [Mode, string, string, string, boolean][] = [
    ['sentences', '✍️', 'Słowa w zdaniach', seen ? 'Odmień słowa, które już znasz' : 'Dostępne po pierwszej sesji', seen > 0],
    ['gender', '🎯', 'Der, die, das', 'Szybki trening rodzajników', words.some((w) => w.pos === 'noun')],
    ['hard', '🪴', 'Trudne słowa', hard ? `${hard} ${plural(hard, 'słowo wymaga', 'słowa wymagają', 'słów wymaga')} podlania` : 'Na razie brak pomyłek', hard > 0],
  ]

  return (
    <div class="page">
      <section class="hero">
        <Garden flowers={learned} sprouts={growing} />
        <div class="hero-text">
          <h1>{done >= goal ? 'Ogród podlany!' : entries.length ? 'Dobrze Cię widzieć' : 'Twój ogród słów'}</h1>
          <p>
            {entries.length
              ? <>{learned} {plural(learned, 'kwiat', 'kwiaty', 'kwiatów')} i {growing} {plural(growing, 'kiełek', 'kiełki', 'kiełków')}{days > 0 && <>, {days}. dzień z rzędu</>}</>
              : 'Każde nauczone słowo zakwitnie tu kwiatem.'}
          </p>
          <div class="goal">
            <div class="bar" role="progressbar" aria-label="Cel na dziś" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(done, goal)}>
              <i style={{ width: `${Math.min(100, (done / goal) * 100)}%` }} />
            </div>
            <span>{done} z {goal} odpowiedzi dziś</span>
          </div>
          <button class="btn primary big" onClick={() => onStart('mix')} disabled={!words.length}>
            {done ? 'Kolejna sesja' : 'Zacznij sesję'}
          </button>
          <p class="small">
            {words.length
              ? due ? `${due} ${plural(due, 'słowo czeka', 'słowa czekają', 'słów czeka')} na powtórkę. Reszta sesji to nowe słowa.` : 'Dziś same nowe słowa.'
              : 'Brak słów dla wybranych poziomów i kategorii. Zmień je w ustawieniach.'}
          </p>
        </div>
      </section>

      {up && (
        <section class="card levelup">
          <h2>Poziom {up.from} masz opanowany</h2>
          <p>Ostatnie odpowiedzi były prawie bezbłędne. Chcesz dodać do mieszanki słowa z {up.to}?</p>
          <div class="row">
            <button class="btn primary" onClick={() => setSettings({ levels: LEVELS.filter((l) => s.settings.levels.includes(l) || l === up.to) })}>Dodaj {up.to}</button>
            <button class="btn" onClick={() => update({ snoozeUntil: today + 14 })}>Nie teraz</button>
          </div>
        </section>
      )}

      <h2>Inne ćwiczenia</h2>
      <div class="modes">
        {modes.map(([m, icon, name, sub, on]) => (
          <button key={m} class="card mode" disabled={!on} onClick={() => onStart(m)}>
            <span class="mode-icon" aria-hidden="true">{icon}</span>
            <span><b>{name}</b><small>{sub}</small></span>
          </button>
        ))}
      </div>
    </div>
  )
}
