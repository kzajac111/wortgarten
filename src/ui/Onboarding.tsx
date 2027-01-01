import { APP_NAME, LEVELS } from '../config'
import { setSettings, update, useStore } from '../lib/store'
import { Chips, Segment } from './Chips'
import { Garden } from './Garden'

const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export function Onboarding() {
  const { settings: s } = useStore()
  return (
    <main class="onboard">
      <div class="hero"><Garden flowers={9} sprouts={7} /></div>
      <h1>{APP_NAME}</h1>
      <p class="lead">Niemieckie słówka z życia, wymieszane z różnych poziomów. Bez zaczynania od zera.</p>
      {ios && !standalone && (
        <p class="note">Najpierw dodaj aplikację do ekranu początkowego: <b>Udostępnij</b>, potem <b>Do ekranu początkowego</b>. Postęp zapisuje się osobno w Safari i w ikonie, więc ucz się zawsze z ikony.</p>
      )}
      <section class="card">
        <h2>Z jakich poziomów mieszać?</h2>
        <Chips label="Poziomy" options={LEVELS.map((l) => [l, l])} value={s.levels} onChange={(levels) => setSettings({ levels })} />
        <h2>Jak ćwiczyć rodzajniki?</h2>
        <Segment label="Rodzajniki" options={[['buttons', 'Przyciski'], ['typed', 'Wpisywanie']]} value={s.article} onChange={(article) => setSettings({ article })} />
        <p class="small">Wszystko zmienisz później w ustawieniach.</p>
      </section>
      <button class="btn primary big wide" onClick={() => update({ onboarded: true })}>Wejdź do ogrodu</button>
    </main>
  )
}
