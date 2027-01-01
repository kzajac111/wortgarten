import { useMemo, useState } from 'preact/hooks'
import { CATEGORIES, LEVELS } from '../config'
import type { Word } from '../lib/parse'
import { plural, useStore } from '../lib/store'
import { WORDS } from '../lib/words'
import { German, WordSheet } from './WordView'

const fold = (s: string) => s.toLowerCase().replace(/ł/g, 'l').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const INDEX = new Map(WORDS.map((w) => [w, fold(`${w.id} ${w.pl.join(' ')}`)]))

export function WordsPage() {
  const s = useStore()
  const [q, setQ] = useState('')
  const [level, setLevel] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [max, setMax] = useState(60)
  const [open, setOpen] = useState<Word | null>(null)

  const list = useMemo(() => {
    const f = fold(q.trim())
    const hidden = new Set(s.hidden)
    return WORDS.filter((w) => {
      const p = s.prog[w.id]
      const st = hidden.has(w.id) ? 'hidden' : p?.learned ? 'learned' : p ? 'learning' : 'new'
      return (!level || w.level === level) && (!cat || w.cat === cat) && (status ? st === status : st !== 'hidden') && (!f || INDEX.get(w)!.includes(f))
    })
  }, [q, level, cat, status, s.prog, s.hidden])

  return (
    <div class="page">
      <h1>Słówka</h1>
      <div class="filters">
        <input type="search" aria-label="Szukaj" placeholder="Szukaj po niemiecku lub polsku" value={q} onInput={(e) => { setQ(e.currentTarget.value); setMax(60) }} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.currentTarget.value)}>
          <option value="">Status</option><option value="learned">Nauczone</option><option value="learning">W nauce</option><option value="new">Nowe</option><option value="hidden">Ukryte</option>
        </select>
        <select aria-label="Poziom" value={level} onChange={(e) => setLevel(e.currentTarget.value)}>
          <option value="">Poziom</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select aria-label="Kategoria" value={cat} onChange={(e) => setCat(e.currentTarget.value)}>
          <option value="">Kategoria</option>{Object.entries(CATEGORIES).map(([id, c]) => <option key={id} value={id}>{c.name}</option>)}
        </select>
      </div>
      <p class="small">{list.length} {plural(list.length, 'słowo', 'słowa', 'słów')}</p>
      <ul class="words">
        {list.slice(0, max).map((w) => {
          const p = s.prog[w.id]
          return (
            <li key={w.id}>
              <button onClick={() => setOpen(w)}>
                <span class="dot" role="img" aria-label={p?.learned ? 'nauczone' : p ? 'w nauce' : 'nowe'}>{p?.learned ? '🌸' : p ? '🌱' : '·'}</span>
                <span class="w"><German w={w} /><small>{w.pl.join(', ')}</small></span>
                <span class="tag lvl">{w.level}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {!list.length && <p>Nic tu nie pasuje. Zmień filtry albo szukane słowo.</p>}
      {list.length > max && <button class="btn wide" onClick={() => setMax(max + 100)}>Pokaż więcej</button>}
      {open && <WordSheet key={open.id} word={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
