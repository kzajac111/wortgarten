import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '../src/config'
import { REBUS, WORDS } from '../src/lib/words'

describe('baza słów', () => {
  it('jest duża i bez duplikatów', () => {
    expect(WORDS.length).toBeGreaterThan(2500)
    const seen = new Set<string>()
    const dup = WORDS.filter((w) => seen.has(w.id) || !seen.add(w.id)).map((w) => `${w.id} (${w.level})`)
    expect(dup).toEqual([])
  })
  it('ma poprawne kategorie, tłumaczenia i zdania', () => {
    const bad = WORDS.filter((w) => !CATEGORIES[w.cat] || w.pl.some((p) => !p) || new Set(w.pl).size !== w.pl.length || !w.gap || /[|{}]/.test(w.emoji))
    expect(bad.map((w) => w.id)).toEqual([])
  })
  it('czasowniki mają Präteritum i Partizip II z posiłkowym', () => {
    expect(WORDS.filter((w) => w.pos === 'verb' && !(w.praet && /^(hat|ist) \S+$/.test(w.part))).map((w) => w.id)).toEqual([])
  })
  it('luka w zdaniu zawiera formę danego słowa', () => {
    const f = (s: string) => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    const irregular = new Set(['liest', 'Gibst', 'nimmt', 'Hilfst', 'Weißt', 'siehst', 'hängt', 'rufe'])
    const bad = WORDS.filter((w) => {
      if (irregular.has(w.gap)) return false
      const g = f(w.gap)
      const forms = [w.lemma, w.plural ?? '', w.part.split(' ')[1] ?? '', w.praet].map(f).filter(Boolean)
      return !forms.some((x) => x.split(' ').some((t) => t.slice(0, 2) === g.slice(0, 2)))
    })
    expect(bad.map((w) => `${w.id} → ${w.gap}`)).toEqual([])
  })
  it('rebusy odnoszą się do istniejących słów', () => {
    const l = new Set(WORDS.map((w) => w.lemma))
    expect(REBUS.filter(([x]) => !l.has(x)).map(([x]) => x)).toEqual([])
  })
})
