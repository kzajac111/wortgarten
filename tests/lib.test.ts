import { describe, expect, it } from 'vitest'
import { checkPolish, explainGerman } from '../src/lib/check'
import { buildSession, mixNew, pickKind, suggestLevel } from '../src/lib/exercise'
import { weakForms } from '../src/lib/parse'
import { grade, markKnown, type Prog } from '../src/lib/srs'
import { defaults, plural, revive, streak } from '../src/lib/store'
import { BY_ID, isAlternative, WORDS } from '../src/lib/words'

const s = defaults().settings

describe('powtórki', () => {
  it('uczy słowa po 4 poprawnych odpowiedziach w różnych dniach, potem powtarza po 14, 30 i 90 dniach', () => {
    let p: Prog | undefined
    let day = 100
    const gaps: number[] = []
    for (let i = 0; i < 7; i++) {
      p = grade(p, true, false, day)
      gaps.push(p.due - day)
      expect(p.learned).toBe(i >= 3)
      day = p.due
    }
    expect(gaps).toEqual([1, 2, 4, 14, 30, 90, 180])
  })
  it('liczy jeden dzień tylko raz', () => {
    const p = grade(grade(undefined, true, false, 5), true, false, 5)
    expect(p.c).toBe(1)
  })
  it('po błędzie nauczone słowo wraca do nauki', () => {
    const p = grade(markKnown(undefined, 1, () => 0), false, false, 15)
    expect(p).toMatchObject({ learned: false, c: 2, due: 16 })
  })
  it('podpowiedź nie zalicza dnia', () => expect(grade(undefined, true, true, 5)).toMatchObject({ c: 0, due: 6 }))
})

describe('ocenianie', () => {
  it('po polsku akceptuje każdy synonim, ale wymaga ogonków', () => {
    expect(checkPolish('Gruby', ['gruby', 'otyły'])).toBe(true)
    expect(checkPolish('gruby, otyły', ['gruby', 'otyły'])).toBe(true)
    expect(checkPolish('otyly', ['gruby', 'otyły'])).toBe(false)
    expect(checkPolish('  ', ['gruby'])).toBe(false)
  })
  it('wyjaśnia błąd', () => {
    expect(explainGerman('tisch', 'Tisch')).toMatch(/wielkość/)
    expect(explainGerman('Apfel', 'Äpfel')).toMatch(/umlaut/)
    expect(explainGerman('Zeil', 'Ziel')).toMatch(/literówka/)
    expect(explainGerman('Haus', 'Ziel')).toBe('')
  })
  it('rozpoznaje inne pasujące słowo', () => {
    expect(isAlternative(BY_ID.get('das Ziel')!, 'Zweck')?.id).toBe('der Zweck')
    expect(isAlternative(BY_ID.get('das Ziel')!, 'Tisch')).toBeUndefined()
  })
})

it('odmienia czasowniki regularne', () => {
  expect(weakForms('arbeiten', 'r')).toEqual({ praet: 'arbeitete', part: 'hat gearbeitet' })
  expect(weakForms('rechnen', 'r').part).toBe('hat gerechnet')
  expect(weakForms('ausbeuten', 'r+aus').part).toBe('hat ausgebeutet')
  expect(weakForms('besuchen', 'r').part).toBe('hat besucht')
  expect(weakForms('beten', 'r').part).toBe('hat gebetet')
  expect(weakForms('aufwachen', 'rs+auf')).toEqual({ praet: 'wachte auf', part: 'ist aufgewacht' })
})

describe('sesja', () => {
  it('miesza poziomy i kategorie', () => {
    const words = WORDS.filter((w) => s.levels.includes(w.level))
    const got = mixNew(words, 16, Math.random)
    expect(new Set(got.map((w) => w.id)).size).toBe(16)
    for (const l of s.levels) expect(got.filter((w) => w.level === l).length).toBe(4)
    expect(new Set(got.map((w) => w.cat)).size).toBeGreaterThan(5)
  })
  it('nauczone słowa wracają rzadziej niż pozostałe', () => {
    const prog: Record<string, Prog> = {}
    WORDS.slice(0, 200).forEach((w, i) => (prog[w.id] = { c: 4, learned: i % 2 === 0, r: 0, due: 1, last: 0, ok: 4, bad: 0 }))
    const q = buildSession('mix', WORDS, prog, s, 10)
    expect(q.length).toBe(15)
    expect(q.filter((e) => prog[e.word.id]?.learned).length).toBe(4)
  })
  it('nie pęka, gdy słów jest mniej niż długość sesji', () => {
    expect(buildSession('mix', WORDS.slice(0, 3), {}, s, 1).length).toBe(3)
    expect(buildSession('sentences', WORDS, {}, s, 1)).toEqual([])
  })
  it('zawsze znajdzie ćwiczenie, nawet gdy prawie wszystko jest wyłączone', () => {
    const off = { ...s, direction: 'pl' as const, pictures: false, genders: false, plurals: false, verbs: false, cloze: false }
    for (const w of WORDS) expect(pickKind(w, undefined, off, Math.random)).toBe('de2pl')
  })
  it('proponuje wyższy poziom dopiero po opanowaniu obecnego', () => {
    const prog: Record<string, Prog> = {}
    WORDS.filter((w) => w.level === 'C1').slice(0, 40).forEach((w) => (prog[w.id] = markKnown(undefined, 1)))
    expect(suggestLevel(WORDS, prog, { C1: '1'.repeat(40) }, s)).toEqual({ from: 'C1', to: 'C2' })
    expect(suggestLevel(WORDS, prog, { C1: '10'.repeat(20) }, s)).toBeNull()
    expect(suggestLevel(WORDS, {}, { C1: '1'.repeat(40) }, s)).toBeNull()
  })
})

describe('stan', () => {
  it('odrzuca obcy plik i przyjmuje własny eksport', () => {
    expect(revive({ foo: 1 })).toBeNull()
    expect(revive(JSON.parse(JSON.stringify(defaults())))).toEqual(defaults())
  })
  it('liczy serię dni', () => {
    expect(streak({ 8: [1, 1], 9: [1, 1] }, 10)).toBe(2)
    expect(streak({ 7: [1, 1] }, 10)).toBe(0)
  })
  it('odmienia polskie liczebniki', () => {
    expect([1, 3, 5, 12, 22].map((n) => plural(n, 'słowo', 'słowa', 'słów'))).toEqual(['słowo', 'słowa', 'słów', 'słów', 'słowa'])
  })
})
