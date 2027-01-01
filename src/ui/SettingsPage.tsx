import { useState } from 'preact/hooks'
import { APP_NAME, CATEGORIES, LEVELS } from '../config'
import { pool, type Settings } from '../lib/exercise'
import { defaults, getState, plural, revive, setSettings, update, useStore } from '../lib/store'
import { WORDS } from '../lib/words'
import { Chips, Segment } from './Chips'

function Toggle({ k, name, sub }: { k: 'pictures' | 'genders' | 'plurals' | 'verbs' | 'cloze'; name: string; sub: string }) {
  const { settings } = useStore()
  return (
    <label class="toggle">
      <span>{name}<small>{sub}</small></span>
      <input type="checkbox" role="switch" checked={settings[k]} onChange={(e) => setSettings({ [k]: e.currentTarget.checked } as Partial<Settings>)} />
    </label>
  )
}

export function SettingsPage() {
  const st = useStore()
  const s = st.settings
  const [msg, setMsg] = useState('')
  const count = pool(WORDS, s, st.hidden).length

  const exportData = async () => {
    const name = `wortgarten-${new Date().toISOString().slice(0, 10)}.json`
    const file = new File([JSON.stringify(getState())], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] }) && navigator.maxTouchPoints > 0) {
      await navigator.share({ files: [file] }).catch(() => {})
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  const importData = async (file?: File) => {
    if (!file) return
    let data = null
    try { data = revive(JSON.parse(await file.text())) } catch { /* obsłużone niżej */ }
    if (!data) return setMsg('To nie jest kopia z tej aplikacji. Wybierz plik wortgarten-….json.')
    if (!confirm('Zastąpić obecny postęp danymi z pliku?')) return
    update(data)
    setMsg('Postęp wczytany.')
  }

  return (
    <div class="page">
      <h1>Ustawienia</h1>

      <section class="card">
        <h2>Poziomy</h2>
        <Chips label="Poziomy" options={LEVELS.map((l) => [l, l])} value={s.levels} onChange={(levels) => setSettings({ levels })} />
        <h2>Kategorie</h2>
        <Chips label="Kategorie" options={Object.entries(CATEGORIES).map(([id, c]) => [id, `${c.icon} ${c.name}`])} value={s.cats} onChange={(cats) => setSettings({ cats })} />
        {s.cats.length < Object.keys(CATEGORIES).length && <button class="btn" onClick={() => setSettings({ cats: Object.keys(CATEGORIES) })}>Włącz wszystkie</button>}
        <p class="small">W mieszance: {count} {plural(count, 'słowo', 'słowa', 'słów')}.</p>
      </section>

      <section class="card">
        <h2>Rodzajniki</h2>
        <Segment label="Rodzajniki" options={[['buttons', 'Przyciski'], ['typed', 'Wpisywanie']]} value={s.article} onChange={(article) => setSettings({ article })} />
        <h2>Kierunek</h2>
        <Segment label="Kierunek" options={[['both', 'Oba'], ['de', 'Na niemiecki'], ['pl', 'Na polski']]} value={s.direction} onChange={(direction) => setSettings({ direction })} />
        <h2>Rodzaje ćwiczeń</h2>
        <Toggle k="cloze" name="Zdania z luką" sub="Słowo w odpowiedniej formie" />
        <Toggle k="pictures" name="Obrazki i rebusy" sub="Odgadnij słowo z rysunku" />
        <Toggle k="genders" name="Rodzajniki" sub="Der, die czy das" />
        <Toggle k="plurals" name="Liczba mnoga" sub="Der Baum, die Bäume" />
        <Toggle k="verbs" name="Formy czasowników" sub="Präteritum i Perfekt" />
      </section>

      <section class="card">
        <h2>Długość sesji</h2>
        <Segment label="Długość sesji" options={[[10, '10'], [15, '15'], [20, '20'], [30, '30']]} value={s.length} onChange={(length) => setSettings({ length })} />
        <h2>Dzienny cel odpowiedzi</h2>
        <Segment label="Dzienny cel" options={[[10, '10'], [20, '20'], [40, '40'], [60, '60']]} value={s.goal} onChange={(goal) => setSettings({ goal })} />
        <h2>Wygląd</h2>
        <Segment label="Wygląd" options={[['auto', 'Jak w systemie'], ['light', 'Jasny'], ['dark', 'Ciemny']]} value={s.theme} onChange={(theme) => setSettings({ theme })} />
      </section>

      <section class="card">
        <h2>Kopia postępu</h2>
        <p class="small">Postęp jest zapisany tylko na tym urządzeniu. Plik z kopią przeniesiesz na iPada lub iPhone'a.</p>
        <div class="row">
          <button class="btn" onClick={exportData}>Zapisz kopię</button>
          <label class="btn">Wczytaj kopię<input class="sr" type="file" accept=".json,application/json" onChange={(e) => { importData(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
          <button class="btn danger" onClick={() => confirm('Usunąć cały postęp? Tego nie da się cofnąć.') && update({ ...defaults(), onboarded: true, settings: s })}>Usuń postęp</button>
        </div>
        {msg && <p role="status">{msg}</p>}
      </section>

      {st.reports.length > 0 && (
        <section class="card">
          <h2>Zgłoszone błędy</h2>
          <ul class="reports">{st.reports.map((r, i) => <li key={i}><b lang="de">{r.id}</b>{r.note && `: ${r.note}`}</li>)}</ul>
          <div class="row">
            <button class="btn" onClick={() => navigator.clipboard.writeText(st.reports.map((r) => `${r.id}: ${r.note}`).join('\n')).then(() => setMsg('Skopiowane.'), () => setMsg('Nie udało się skopiować.'))}>Kopiuj listę</button>
            <button class="btn" onClick={() => update({ reports: [] })}>Wyczyść</button>
          </div>
        </section>
      )}
      <p class="small center">{APP_NAME}, {WORDS.length} haseł od A1 do C2</p>
    </div>
  )
}
