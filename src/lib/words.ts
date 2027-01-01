import type { Level } from '../config'
import { parseFile, type Word } from './parse'

const files = import.meta.glob('../../data/*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const WORDS: Word[] = []
let rebusRaw = ''
for (const [path, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
  const name = path.split('/').pop()!
  if (name === 'rebus.txt') rebusRaw = raw
  else WORDS.push(...parseFile(raw, name.slice(0, 2).toUpperCase() as Level))
}

export const BY_ID = new Map(WORDS.map((w) => [w.id, w]))

const byLemma = new Map<string, Word[]>()
for (const w of WORDS) byLemma.set(w.lemma, [...(byLemma.get(w.lemma) ?? []), w])

export const REBUS: [string, string][] = rebusRaw.split('\n').filter(Boolean).map((l) => l.split('|') as [string, string])
for (const [lemma, pic] of REBUS) {
  const w = byLemma.get(lemma)?.[0]
  if (w) w.rebus = pic.replaceAll('+', ' + ')
}

/** Inne słowa z bazy, które też pasują do pytania (wspólne znaczenie lub ten sam obrazek). */
export function isAlternative(target: Word, typedLemma: string): Word | undefined {
  return byLemma.get(typedLemma)?.find(
    (w) => w.id !== target.id && w.lemma !== target.lemma &&
      (w.pl.some((p) => target.pl.includes(p)) || (!!w.emoji && w.emoji === target.emoji)),
  )
}

const mainMeaning = new Map<string, number>()
for (const w of WORDS) for (const p of w.pl) mainMeaning.set(`${w.pos}:${p}`, (mainMeaning.get(`${w.pos}:${p}`) ?? 0) + 1)

/** Czy polskie pytanie jest niejednoznaczne, więc wypada pokazać pierwszą literę. */
export const isAmbiguous = (w: Word) => (mainMeaning.get(`${w.pos}:${w.pl[0]}`) ?? 0) > 1
