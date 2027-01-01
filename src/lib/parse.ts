import type { Level } from '../config'

export type Pos = 'noun' | 'verb' | 'other' | 'phrase'

export interface Word {
  /** Zapis słownikowy, np. „der Tisch”, „sich freuen”. Służy też jako stały identyfikator postępu. */
  id: string
  level: Level
  cat: string
  pos: Pos
  /** Słowo bez rodzajnika i bez „sich”. */
  lemma: string
  arts: string[]
  plural: string | null
  pluralOnly: boolean
  reflexive: boolean
  praet: string
  part: string
  pl: string[]
  before: string
  gap: string
  after: string
  emoji: string
  rebus: string
}

const INSEPARABLE = /^(be|ge|er|ver|zer|ent|emp|miss|über|unter|wider|wieder|hinter|um|voll)(.+)$/

/** Regularna odmiana: „r” (haben), „rs” (sein), „r+ab” (rozdzielne). */
export function weakForms(verb: string, rule: string): { praet: string; part: string } {
  const [kind, prefix = ''] = rule.split('+')
  const base = verb.slice(prefix.length)
  const stem = /(el|er)n$/.test(base) ? base.slice(0, -1) : base.replace(/e?n$/, '')
  const e = /([td]|ch[mn]|[^aeiouäöülrhmn][mn])$/.test(stem) && !/(el|er)$/.test(stem) ? 'e' : ''
  const m = /^beut/.test(base) ? null : INSEPARABLE.exec(base)
  const rest = m ? m[2].replace(/e?n$/, '') : ''
  const noGe = /ieren$/.test(base) || (m !== null && /[aeiouäöü]/.test(rest) && !/^(e[lr])$/.test(rest))
  const praet = `${stem}${e}te`
  const part = `${noGe ? '' : 'ge'}${stem}${e}t`
  return {
    praet: prefix ? `${praet} ${prefix}` : praet,
    part: `${kind === 'rs' ? 'ist' : 'hat'} ${prefix}${part}`,
  }
}

function pluralOf(lemma: string, code: string): string | null {
  if (code === '-') return null
  if (code === '=') return lemma
  if (code.startsWith('+')) return lemma + code.slice(1)
  return code
}

export function parseFile(raw: string, level: Level): Word[] {
  const out: Word[] = []
  let cat = ''
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    if (line.startsWith('#')) {
      cat = line.slice(1).trim()
      continue
    }
    const [head, forms, pl, sentence, emoji = ''] = line.split('|')
    const g = /^([^{]*)\{([^}]+)\}([^{]*)$/.exec(sentence ?? '')
    if (!g) throw new Error(`Zły zapis zdania: ${line}`)
    const w: Word = {
      id: head, level, cat, pos: 'other', lemma: head, arts: [], plural: null, pluralOnly: false,
      reflexive: false, praet: '', part: '', pl: pl.split(';').map((s) => s.trim()),
      before: g[1], gap: g[2], after: g[3], emoji, rebus: '',
    }
    const noun = /^((?:der|die|das)(?:\/(?:der|die|das))*) (.+)$/.exec(head)
    if (forms && noun) {
      w.pos = 'noun'
      w.arts = noun[1].split('/')
      w.lemma = noun[2]
      w.pluralOnly = forms === 'pl'
      w.plural = w.pluralOnly ? w.lemma : pluralOf(w.lemma, forms)
    } else if (forms) {
      w.pos = 'verb'
      w.reflexive = head.startsWith('sich ')
      w.lemma = head.replace(/^sich /, '')
      if (/^rs?(\+|$)/.test(forms)) Object.assign(w, weakForms(w.lemma, forms))
      else [w.praet, w.part] = forms.split(',').map((s) => s.trim())
    } else if (head.includes(' ')) {
      w.pos = 'phrase'
    }
    out.push(w)
  }
  return out
}
