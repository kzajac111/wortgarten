import type { Word } from './parse'

export const clean = (s: string) => s.normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim()

const fold = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
const foldPl = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Liczba pomyłek; przestawienie dwóch sąsiednich liter liczy się jako jedna. */
function distance(a: string, b: string): number {
  let prev: number[] = []
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], prev[j - 2] + 1)
    }
    prev = row
    row = next
  }
  return row[b.length]
}

/** Dlaczego niemiecka odpowiedź jest błędna. Ocena jest ścisła, ale powód ma uczyć. */
export function explainGerman(typed: string, expected: string, word?: Word): string {
  const t = clean(typed)
  if (!t) return ''
  if (t.toLowerCase() === expected.toLowerCase()) return 'Liczy się wielkość liter.'
  if (fold(t) === fold(expected)) return 'Zwróć uwagę na umlaut lub ß.'
  if (word && [word.lemma, word.plural, word.praet, word.part.replace(/^(hat|ist) /, '')].includes(t)) return 'Dobre słowo, ale nie ta forma.'
  return distance(t.toLowerCase(), expected.toLowerCase()) <= (expected.length > 5 ? 2 : 1) ? 'Bardzo blisko, to literówka.' : ''
}

const plKey = (s: string) => clean(s).toLowerCase()

export function checkPolish(typed: string, accepted: string[]): boolean {
  const ok = new Set(accepted.map(plKey))
  const parts = typed.split(/[,;/]/).map(plKey).filter(Boolean)
  return parts.length > 0 && parts.every((p) => ok.has(p))
}

export function explainPolish(typed: string, accepted: string[]): string {
  const t = clean(typed)
  if (!t) return ''
  if (accepted.some((a) => foldPl(a) === foldPl(t))) return 'Brakuje polskich znaków.'
  return accepted.some((a) => a.length > 3 && distance(foldPl(a), foldPl(t)) === 1) ? 'Bardzo blisko, to literówka.' : ''
}
