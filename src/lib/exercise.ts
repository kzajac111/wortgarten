import { LEVELS, type Level } from '../config'
import type { Word } from './parse'
import type { Prog } from './srs'

export type Kind = 'pl2de' | 'de2pl' | 'emoji' | 'rebus' | 'gender' | 'plural' | 'praet' | 'part' | 'cloze'
export type Mode = 'mix' | 'sentences' | 'gender' | 'hard'

export interface Exercise {
  word: Word
  kind: Kind
  /** W zdaniu pokazujemy formę podstawową, dopóki słowo nie jest nauczone. */
  showLemma: boolean
  retry: number
}

export interface Settings {
  levels: Level[]
  cats: string[]
  length: number
  goal: number
  article: 'buttons' | 'typed'
  direction: 'both' | 'de' | 'pl'
  pictures: boolean
  genders: boolean
  plurals: boolean
  verbs: boolean
  cloze: boolean
  theme: 'auto' | 'light' | 'dark'
}

type Rnd = () => number

function weighted<T>(items: [T, number][], rnd: Rnd): T | undefined {
  const total = items.reduce((s, [, n]) => s + n, 0)
  let x = rnd() * total
  for (const [v, n] of items) if ((x -= n) < 0) return v
  return items[0]?.[0]
}

export function shuffle<T>(a: T[], rnd: Rnd): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export function pickKind(w: Word, p: Prog | undefined, s: Settings, rnd: Rnd): Kind {
  const stage = p?.learned ? 4 : (p?.c ?? 0)
  // wagi dla etapów: [0–1, 2, 3, nauczone]; ostatni krok nauki zawsze wymaga napisania słowa po niemiecku
  const col = stage <= 1 ? 0 : stage - 1
  const c: [Kind, number][] = []
  const add = (k: Kind, on: boolean, weights: number[]) => on && weights[col] > 0 && c.push([k, weights[col]])
  const noun = w.pos === 'noun'
  const phrase = w.pos === 'phrase'
  add('pl2de', s.direction !== 'pl' && !phrase, [3, 3, 3, 3])
  add('de2pl', s.direction !== 'de', phrase ? [2, 1, 0, 1] : [3, 1, 0, 1])
  add('emoji', s.pictures && !!w.emoji && !phrase, [3, 1, 1, 1])
  add('rebus', s.pictures && !!w.rebus, [4, 2, 1, 1])
  add('gender', s.genders && noun && !w.pluralOnly, [2, 1, 0, 0])
  add('plural', s.plurals && noun && !w.pluralOnly && !!w.plural, [0, 2, 0, 1])
  add('praet', s.verbs && w.pos === 'verb', [0, 1, 0, 0.5])
  add('part', s.verbs && w.pos === 'verb', [0, 1, 0, 0.5])
  add('cloze', s.cloze, phrase ? [3, 4, 4, 6] : [p ? 1 : 0, 4, 5, 7])
  return weighted(c, rnd) ?? (phrase ? 'cloze' : s.direction === 'pl' ? 'de2pl' : 'pl2de')
}

export function pool(words: Word[], s: Settings, hidden: string[]): Word[] {
  const h = new Set(hidden)
  return words.filter((w) => s.levels.includes(w.level) && s.cats.includes(w.cat) && !h.has(w.id))
}

/** Nowe słowa na przemian z losowych poziomów i kategorii, aby żaden większy zbiór nie dominował. */
export function mixNew(words: Word[], n: number, rnd: Rnd): Word[] {
  const byLevel = new Map<Level, Map<string, Word[]>>()
  for (const w of shuffle(words, rnd)) {
    const cats = byLevel.get(w.level) ?? new Map<string, Word[]>()
    byLevel.set(w.level, cats.set(w.cat, [...(cats.get(w.cat) ?? []), w]))
  }
  const out: Word[] = []
  while (out.length < n && byLevel.size) {
    for (const level of shuffle([...byLevel.keys()], rnd)) {
      if (out.length >= n) break
      const cats = byLevel.get(level)!
      const used = new Set(out.slice(-4).map((w) => w.cat))
      const keys = [...cats.keys()]
      const free = keys.filter((k) => !used.has(k))
      const cat = (free.length ? free : keys)[Math.floor(rnd() * (free.length || keys.length))]
      out.push(cats.get(cat)!.pop()!)
      if (!cats.get(cat)!.length) cats.delete(cat)
      if (!cats.size) byLevel.delete(level)
    }
  }
  return out
}

export function buildSession(mode: Mode, words: Word[], prog: Record<string, Prog>, s: Settings, today: number, rnd: Rnd = Math.random): Exercise[] {
  const n = s.length
  const make = (word: Word, kind: Kind): Exercise => ({ word, kind, showLemma: !prog[word.id]?.learned, retry: 0 })
  const known = words.filter((w) => prog[w.id])
  const byDue = (a: Word, b: Word) => prog[a.id].due - prog[b.id].due

  if (mode === 'sentences') {
    const learned = shuffle(known.filter((w) => prog[w.id].learned), rnd)
    const learning = shuffle(known.filter((w) => !prog[w.id].learned), rnd)
    return [...learned, ...learning].slice(0, n).map((w) => make(w, 'cloze'))
  }
  if (mode === 'hard') {
    const hard = known.filter((w) => prog[w.id].bad > 0 && !prog[w.id].learned)
      .sort((a, b) => prog[b.id].bad - prog[b.id].ok - (prog[a.id].bad - prog[a.id].ok))
    return shuffle(hard.slice(0, n), rnd).map((w) => make(w, pickKind(w, prog[w.id], s, rnd)))
  }
  if (mode === 'gender') {
    const nouns = words.filter((w) => w.pos === 'noun' && !w.pluralOnly)
    return mixNew(nouns, n, rnd).map((w) => make(w, 'gender'))
  }

  const due = shuffle(known.filter((w) => prog[w.id].due <= today), rnd).sort(byDue)
  const review = due.filter((w) => prog[w.id].learned).slice(0, Math.ceil(n * 0.25))
  const learning = due.filter((w) => !prog[w.id].learned).slice(0, Math.round(n * 0.6))
  const chosen = [...review, ...learning]
  chosen.push(...mixNew(words.filter((w) => !prog[w.id]), n - chosen.length, rnd))
  if (chosen.length < n) {
    const have = new Set(chosen)
    chosen.push(...[...due, ...known.sort(byDue)].filter((w) => !have.has(w) && have.add(w)).slice(0, n - chosen.length))
  }
  return shuffle(chosen, rnd).map((w) => make(w, pickKind(w, prog[w.id], s, rnd)))
}

export const LEVEL_MIN_LEARNED = 40
export const LEVEL_MIN_ACCURACY = 0.85
export const LEVEL_WINDOW = 40

/** Następny poziom, jeśli najwyższy włączony jest opanowany: dużo nauczonych słów i wysoka skuteczność. */
export function suggestLevel(words: Word[], prog: Record<string, Prog>, recent: Partial<Record<Level, string>>, s: Settings): { from: Level; to: Level } | null {
  const top = [...LEVELS].reverse().find((l) => s.levels.includes(l))
  if (!top || top === 'C2') return null
  const learned = words.filter((w) => w.level === top && prog[w.id]?.learned).length
  const r = recent[top] ?? ''
  if (learned < LEVEL_MIN_LEARNED || r.length < LEVEL_WINDOW) return null
  return [...r].filter((x) => x === '1').length / r.length >= LEVEL_MIN_ACCURACY ? { from: top, to: LEVELS[LEVELS.indexOf(top) + 1] } : null
}
