import { useEffect, useState } from 'preact/hooks'
import { CATEGORIES, LEVELS, type Level } from '../config'
import { LEVEL_WINDOW, type Settings } from './exercise'
import { dayNumber, grade, markKnown, type Prog } from './srs'

const KEY = 'wortgarten'

export interface State {
  v: 1
  onboarded: boolean
  settings: Settings
  prog: Record<string, Prog>
  hidden: string[]
  /** Własne polskie synonimy. */
  syn: Record<string, string[]>
  reports: { id: string; note: string }[]
  /** Aktywność: numer dnia → [odpowiedzi, poprawne]. */
  days: Record<number, [number, number]>
  /** Ostatnie odpowiedzi na poziomie, np. "1101". */
  recent: Partial<Record<Level, string>>
  snoozeUntil: number
}

export const defaults = (): State => ({
  v: 1,
  onboarded: false,
  settings: {
    levels: ['A2', 'B1', 'B2', 'C1'], cats: Object.keys(CATEGORIES), length: 15, goal: 20, article: 'buttons', direction: 'both',
    pictures: true, genders: true, plurals: true, verbs: true, cloze: true, theme: 'auto',
  },
  prog: {}, hidden: [], syn: {}, reports: [], days: {}, recent: {}, snoozeUntil: 0,
})

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Sprawdza i uzupełnia dane z pliku lub pamięci; zwraca null, gdy to nie jest kopia z tej aplikacji. */
export function revive(raw: unknown): State | null {
  if (!isObj(raw) || raw.v !== 1 || !isObj(raw.prog) || !isObj(raw.settings)) return null
  const d = defaults()
  const prog: Record<string, Prog> = {}
  for (const [id, p] of Object.entries(raw.prog)) {
    if (isObj(p) && ['c', 'r', 'due', 'last', 'ok', 'bad'].every((k) => Number.isFinite(p[k]))) prog[id] = { ...(p as unknown as Prog), learned: p.learned === true }
  }
  const s = { ...d.settings, ...(raw.settings as Partial<Settings>) }
  s.levels = Array.isArray(s.levels) ? LEVELS.filter((l) => s.levels.includes(l)) : []
  s.cats = Array.isArray(s.cats) ? s.cats.filter((c) => CATEGORIES[c]) : []
  if (!s.levels.length) s.levels = d.settings.levels
  if (!s.cats.length) s.cats = d.settings.cats
  if (!Number.isFinite(s.length) || s.length < 1) s.length = d.settings.length
  if (!Number.isFinite(s.goal) || s.goal < 1) s.goal = d.settings.goal
  return {
    ...d, prog, settings: s,
    onboarded: raw.onboarded === true,
    hidden: Array.isArray(raw.hidden) ? raw.hidden.filter((x) => typeof x === 'string') : [],
    syn: isObj(raw.syn) ? Object.fromEntries(Object.entries(raw.syn).filter(([, v]) => Array.isArray(v))) as State['syn'] : {},
    reports: Array.isArray(raw.reports) ? raw.reports.filter((r) => isObj(r) && typeof r.id === 'string' && typeof r.note === 'string') as State['reports'] : [],
    days: isObj(raw.days) ? Object.fromEntries(Object.entries(raw.days).filter(([, v]) => Array.isArray(v) && v.length === 2)) as State['days'] : {},
    recent: isObj(raw.recent) ? Object.fromEntries(Object.entries(raw.recent).filter(([, v]) => typeof v === 'string')) as State['recent'] : {},
    snoozeUntil: Number(raw.snoozeUntil) || 0,
  }
}

function load(): State {
  try {
    return revive(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? defaults()
  } catch {
    return defaults()
  }
}

let state = load()
let saveFailed = false
const subs = new Set<() => void>()

export const getState = () => state
export const didSaveFail = () => saveFailed

export function update(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    saveFailed = false
  } catch {
    saveFailed = true
  }
  subs.forEach((f) => f())
}

export function useStore(): State {
  const [, force] = useState(0)
  useEffect(() => {
    const f = () => force((n) => n + 1)
    subs.add(f)
    return () => void subs.delete(f)
  }, [])
  return state
}

export const setSettings = (p: Partial<Settings>) => update((s) => ({ settings: { ...s.settings, ...p } }))

/** Zapisuje odpowiedź; zwraca true, gdy słowo właśnie zostało nauczone. */
export function recordAnswer(id: string, level: Level, correct: boolean, hinted: boolean): boolean {
  const today = dayNumber()
  const prev = state.prog[id]
  const next = grade(prev, correct, hinted, today)
  const [n, ok] = state.days[today] ?? [0, 0]
  update((s) => ({
    prog: { ...s.prog, [id]: next },
    days: { ...s.days, [today]: [n + 1, ok + (correct ? 1 : 0)] },
    recent: { ...s.recent, [level]: ((s.recent[level] ?? '') + (correct ? '1' : '0')).slice(-LEVEL_WINDOW) },
  }))
  return next.learned && !prev?.learned
}

/** Cofa ostatnią odpowiedź (stan sprzed oceny), np. gdy własny synonim był poprawny. */
export const snapshot = (id: string) => ({ prog: state.prog[id], days: state.days, recent: state.recent })
export function restore(id: string, snap: ReturnType<typeof snapshot>) {
  update((s) => {
    const prog = { ...s.prog }
    if (snap.prog) prog[id] = snap.prog
    else delete prog[id]
    return { prog, days: snap.days, recent: snap.recent }
  })
}

export const setKnown = (id: string) => update((s) => ({ prog: { ...s.prog, [id]: markKnown(s.prog[id], dayNumber()) } }))
export const resetWord = (id: string) => update((s) => {
  const prog = { ...s.prog }
  delete prog[id]
  return { prog }
})
export const toggleHidden = (id: string) => update((s) => ({ hidden: s.hidden.includes(id) ? s.hidden.filter((x) => x !== id) : [...s.hidden, id] }))
export const addSynonym = (id: string, text: string) => update((s) => ({ syn: { ...s.syn, [id]: [...new Set([...(s.syn[id] ?? []), text])] } }))

/** Dni z rzędu z choć jedną odpowiedzią. Dzisiejszy brak jeszcze nie przerywa serii. */
export function streak(days: State['days'], today: number): number {
  let d = days[today] ? today : today - 1
  let n = 0
  while (days[d]) { n++; d-- }
  return n
}

export const plural = (n: number, one: string, few: string, many: string) =>
  n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many
