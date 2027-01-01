import { flushSync } from 'preact/compat'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { checkPolish, clean, explainGerman, explainPolish } from '../lib/check'
import type { Exercise } from '../lib/exercise'
import type { Word } from '../lib/parse'
import { addSynonym, plural, recordAnswer, restore, setKnown, snapshot, useStore } from '../lib/store'
import { PART_ALT, PLURAL_ALT, PRAET_ALT } from '../lib/variants'
import { isAlternative, isAmbiguous } from '../lib/words'
import { Art, Forms, German, Sentence, Tags, WordSheet } from './WordView'

const ARTS = ['der', 'die', 'das']
const TASK: Record<Exercise['kind'], string> = {
  pl2de: 'Napisz po niemiecku',
  de2pl: 'Napisz po polsku',
  emoji: 'Co widzisz na obrazku?',
  rebus: 'Rebus: złóż jedno słowo',
  gender: 'Jaki to rodzajnik?',
  plural: 'Napisz liczbę mnogą',
  praet: 'Napisz formę Präteritum (ich)',
  part: 'Napisz Perfekt: hat lub ist + Partizip II',
  cloze: 'Uzupełnij zdanie właściwą formą',
}
const POS: Record<Word['pos'], string> = { noun: 'rzeczownik', verb: 'czasownik', other: '', phrase: 'zwrot' }

/** Wszystkie poprawne odpowiedzi; pierwsza jest pokazywana jako wzór. */
function accepted(e: Exercise, typedArticle: boolean): string[] {
  const w = e.word
  switch (e.kind) {
    case 'gender': return w.arts
    case 'plural': return [w.plural!, ...(PLURAL_ALT[w.lemma] ?? [])]
    case 'praet': return [w.praet, ...(PRAET_ALT[w.lemma] ?? [])]
    case 'part': return [w.part, ...(PART_ALT[w.lemma] ?? [])]
    case 'cloze': return [w.gap]
    default: {
      const base = (w.reflexive ? 'sich ' : '') + w.lemma
      return typedArticle && w.pos === 'noun' ? w.arts.map((a) => `${a} ${base}`) : [base]
    }
  }
}

const mask = (w: Word) => w.lemma[0] + w.lemma.slice(1).replace(/[^\s-]/g, '·')

interface Result { ok: boolean; reason: string; typed: string; learned: boolean }

export function Session({ queue: initial, onExit, onAgain }: { queue: Exercise[]; onExit: () => void; onAgain: () => void }) {
  const s = useStore()
  const [queue, setQueue] = useState(initial)
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [art, setArt] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [msg, setMsg] = useState('')
  const [hint, setHint] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [marked, setMarked] = useState(false)
  const [score, setScore] = useState({ ok: 0, n: 0, learned: [] as Word[], wrong: [] as Word[] })
  const input = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const undo = useRef<(() => void) | null>(null)

  const finished = i >= queue.length
  const e = queue[Math.min(i, queue.length - 1)]
  const w = e.word
  const toPolish = e.kind === 'de2pl'
  const writesWord = e.kind === 'pl2de' || e.kind === 'emoji' || e.kind === 'rebus'
  const typedArticle = s.settings.article === 'typed'
  const artButtons = !typedArticle && w.pos === 'noun' && (writesWord || e.kind === 'gender')
  const tapOnly = e.kind === 'gender' && !typedArticle
  const answers = accepted(e, typedArticle)
  const fullAnswer = artButtons && writesWord ? `${w.arts[0]} ${answers[0]}` : answers[0]

  useEffect(() => { if (!tapOnly && !finished) input.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (result) panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [result])

  function finish(ok: boolean, reason: string, typed: string) {
    let learned = false
    undo.current = null
    if (e.retry === 0) {
      const snap = snapshot(w.id)
      const before = { queue, score }
      undo.current = () => {
        restore(w.id, snap)
        setQueue(before.queue)
        setScore({ ...before.score, n: before.score.n + 1, ok: before.score.ok + 1 })
      }
      learned = recordAnswer(w.id, w.level, ok, hint)
      setScore((x) => ({
        ok: x.ok + (ok ? 1 : 0), n: x.n + 1,
        learned: learned ? [...x.learned, w] : x.learned, wrong: ok ? x.wrong : [...x.wrong, w],
      }))
    }
    if (!ok && e.retry < 2) {
      setQueue((q) => {
        const at = Math.min(i + 4, q.length)
        return [...q.slice(0, at), { ...e, retry: e.retry + 1 }, ...q.slice(at)]
      })
    }
    setMsg('')
    setResult({ ok, reason, typed, learned })
  }

  function check(chosen = art) {
    if (e.kind === 'gender' && !typedArticle) {
      if (chosen) finish(w.arts.includes(chosen), '', chosen)
      return
    }
    let t = clean(text)
    if (!t) return setMsg('Wpisz odpowiedź albo wybierz „Nie wiem”.')
    if (toPolish) {
      const all = [...w.pl, ...(s.syn[w.id] ?? [])]
      const ok = checkPolish(t, all)
      return finish(ok, ok ? '' : explainPolish(t, all), t)
    }
    if (artButtons && !chosen) return setMsg('Wybierz jeszcze rodzajnik.')
    if (e.kind === 'plural') t = t.replace(/^die /, '')
    const bare = t.replace(/^(der|die|das|sich) /, '')
    const wordOk = answers.includes(t)
    if (!wordOk && (writesWord || e.kind === 'cloze')) {
      const other = isAlternative(w, bare)
      if (other) return setMsg(`„${other.id}” też tu pasuje, ale szukam innego słowa na literę ${(e.kind === 'cloze' ? w.gap : w.lemma)[0]}.`)
    }
    const artOk = !artButtons || w.arts.includes(chosen)
    let reason = ''
    if (wordOk && !artOk) reason = 'Słowo dobrze, ale nie ten rodzajnik.'
    else if (!wordOk && typedArticle && writesWord && w.pos === 'noun') {
      reason = bare === w.lemma ? (t === bare ? 'Brakuje rodzajnika.' : 'Słowo dobrze, ale nie ten rodzajnik.') : explainGerman(bare, w.lemma, w)
    } else if (!wordOk && w.reflexive && t === w.lemma && writesWord) reason = 'To czasownik zwrotny, brakuje „sich”.'
    else if (!wordOk && e.kind === 'part' && w.part.endsWith(` ${t.split(' ').pop()}`)) reason = t.includes(' ') ? 'Imiesłów dobrze, ale nie ten czasownik posiłkowy.' : 'Imiesłów dobrze, brakuje „hat” lub „ist”.'
    else if (!wordOk) reason = explainGerman(t, answers[0], w)
    finish(wordOk && artOk, reason, artButtons ? `${chosen} ${t}` : t)
  }

  function next() {
    // flushSync w obsłudze dotknięcia: tylko wtedy iOS pozwala ponownie otworzyć klawiaturę
    flushSync(() => {
      setI(i + 1); setText(''); setArt(''); setResult(null); setMsg(''); setHint(false); setMarked(false)
    })
    scrollTo(0, 0)
    input.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (sheet || finished || ev.metaKey || ev.ctrlKey) return
      const inField = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLButtonElement
      if (ev.key === 'Enter' && !inField && result) { ev.preventDefault(); next() }
      if (tapOnly && !result && ['1', '2', '3'].includes(ev.key)) { const a = ARTS[+ev.key - 1]; setArt(a); check(a) }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  if (finished) {
    const pct = score.n ? Math.round((score.ok / score.n) * 100) : 0
    return (
      <main class="session summary">
        <div class="burst" aria-hidden="true">{score.learned.length ? '🌸' : pct >= 70 ? '🌷' : '🌱'}</div>
        <h1>{pct >= 90 ? 'Pięknie!' : pct >= 60 ? 'Dobra robota' : 'To był trening, nie test'}</h1>
        <p>Za pierwszym razem dobrze: {score.ok} z {score.n}.</p>
        {score.learned.length > 0 && (
          <section class="card"><h2>Zakwitły nowe słowa</h2>
            {score.learned.map((x) => <p key={x.id}>🌸 <German w={x} /> <span class="muted">{x.pl[0]}</span></p>)}
          </section>
        )}
        {score.wrong.length > 0 && (
          <section class="card"><h2>Wrócą jutro</h2>
            {score.wrong.map((x) => <p key={x.id}><German w={x} /> <span class="muted">{x.pl[0]}</span></p>)}
          </section>
        )}
        <div class="row center">
          <button class="btn primary big" onClick={onAgain}>Jeszcze jedna</button>
          <button class="btn big" onClick={onExit}>Wróć do ogrodu</button>
        </div>
      </main>
    )
  }

  const keys = toPolish ? 'ąćęłńóśźż' : 'äöüßÄÖÜ'
  const insert = (ch: string) => {
    const el = input.current!
    const a = el.selectionStart ?? text.length
    const b = el.selectionEnd ?? a
    setText(text.slice(0, a) + ch + text.slice(b))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + 1, a + 1) })
  }
  const keep = (ev: Event) => ev.preventDefault() // dotknięcie przycisku nie zamyka klawiatury
  const freeLetter = writesWord && e.kind === 'pl2de' && isAmbiguous(w)
  const clozeLemma = e.kind === 'cloze' && w.pos !== 'phrase' && (hint || (e.showLemma && w.gap !== w.lemma))

  return (
    <main class="session">
      <header class="s-top">
        <button class="x" aria-label="Zakończ sesję" onClick={onExit}>✕</button>
        <div class="bar" role="progressbar" aria-label="Postęp sesji" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={i}>
          <i style={{ width: `${(i / queue.length) * 100}%` }} />
        </div>
        <span class="count">{i + 1}/{queue.length}</span>
      </header>

      <section class="ask">
        <div class="ask-meta"><Tags w={w} />{e.retry > 0 && <span class="tag again">jeszcze raz</span>}</div>
        <p class="task" id="task">{TASK[e.kind]}</p>

        {e.kind === 'pl2de' && <h1 class="prompt">{w.pl.join(', ')}</h1>}
        {(e.kind === 'emoji' || e.kind === 'rebus') && <div class="picture" role="img" aria-label="Obrazek do odgadnięcia">{e.kind === 'emoji' ? w.emoji : w.rebus}</div>}
        {e.kind === 'rebus' && <p class="sub">{w.pl[0]}</p>}
        {(e.kind === 'emoji' || e.kind === 'rebus') && <p class="mask" aria-label={`Pierwsza litera ${w.lemma[0]}, liter: ${w.lemma.length}`}>{mask(w)}</p>}
        {(toPolish || e.kind === 'praet' || e.kind === 'part') && <h1 class="prompt"><German w={w} /></h1>}
        {(e.kind === 'gender' || e.kind === 'plural') && <h1 class="prompt" lang="de">{e.kind === 'plural' && <><Art a={w.arts[0]} /> </>}{w.lemma}</h1>}
        {(e.kind === 'gender' || e.kind === 'plural' || e.kind === 'praet' || e.kind === 'part') && <p class="sub">{w.pl.join(', ')}</p>}
        {e.kind === 'cloze' && (
          <>
            <Sentence w={w} gap={<span class={`gap ${result ? (result.ok ? 'ok' : 'no') : ''}`}>{result ? w.gap : text || '\u00a0'}</span>} />
            <p class="sub">{w.pos === 'phrase' ? <>zwrot: {w.pl.join(', ')}</> : w.pl.join(', ')}{clozeLemma && <> · <span lang="de">{w.reflexive && 'sich '}{w.lemma}</span></>}</p>
          </>
        )}
        {e.kind === 'pl2de' && (
          <p class="sub">{[POS[w.pos], w.reflexive && 'zwrotny', (freeLetter && !hint) && `na literę ${w.lemma[0]}`].filter(Boolean).join(', ')}</p>
        )}
        {hint && (writesWord || e.kind === 'cloze') && <p class="mask">{e.kind === 'cloze' ? w.gap[0] + w.gap.slice(1).replace(/\S/g, '·') : mask(w)}</p>}
      </section>

      <form class="answer" onSubmit={(ev) => { ev.preventDefault(); result ? next() : check() }}>
        {artButtons && (
          <div class="arts" role="group" aria-label="Rodzajnik">
            {ARTS.map((a) => (
              <button
                type="button" key={a} lang="de" aria-pressed={art === a} disabled={!!result}
                class={`${a} ${art === a ? 'on' : ''} ${result && w.arts.includes(a) ? 'right' : ''}`}
                onPointerDown={keep} onMouseDown={keep}
                onClick={() => { setArt(a); setMsg(''); if (tapOnly) check(a) }}
              >{a}</button>
            ))}
          </div>
        )}
        <div class={tapOnly ? 'gone' : 'field'}>
          <input
            ref={input} value={text} aria-labelledby="task" lang={toPolish ? 'pl' : 'de'}
            class={result ? (result.ok ? 'ok' : 'no') : ''}
            type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck={false} enterkeyhint={result ? 'next' : 'done'}
            placeholder={toPolish ? 'po polsku' : e.kind === 'part' ? 'hat … / ist …' : typedArticle && w.pos === 'noun' && writesWord ? 'der / die / das …' : 'po niemiecku'}
            onInput={(ev) => { if (result) { ev.currentTarget.value = text; return } setText(ev.currentTarget.value); setMsg('') }}
          />
          {!result && <div class="keys">{[...keys].map((ch) => <button type="button" key={ch} onPointerDown={keep} onMouseDown={keep} onClick={() => insert(ch)}>{ch}</button>)}</div>}
        </div>
        <p class="msg" role="status">{msg}</p>

        {!result ? (
          <div class="row actions">
            {!tapOnly && <button class="btn primary" type="submit" onPointerDown={keep} onMouseDown={keep}>Sprawdź</button>}
            {(writesWord || e.kind === 'cloze') && !hint && <button class="btn" type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => setHint(true)}>Podpowiedź</button>}
            <button class="btn" type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => finish(false, '', '')}>Nie wiem</button>
          </div>
        ) : (
          <div ref={panel} class={`result ${result.ok ? 'ok' : 'no'}`}>
            <div aria-live="polite">
              <p class="verdict">{result.ok ? (result.learned ? '🌸 Dobrze! To słowo jest już nauczone.' : '✓ Dobrze!') : '✗ Jeszcze nie.'} {result.reason}</p>
              {!result.ok && !toPolish && <p class="right-answer" lang="de">{e.kind === 'gender' ? `${w.arts.join('/')} ${w.lemma}` : fullAnswer}</p>}
            </div>
            <p class="full"><German w={w} /> <span class="muted">{w.pl.join(', ')}</span></p>
            <Forms w={w} />
            {e.kind !== 'cloze' && <Sentence w={w} gap={<b>{w.gap}</b>} />}
            {result.ok && hint && <p class="small">Z podpowiedzią, więc słowo wróci jutro.</p>}
            <div class="row actions">
              <button class="btn primary" type="submit" onPointerDown={keep} onMouseDown={keep}>Dalej</button>
              {toPolish && !result.ok && result.typed && (
                <button class="btn" type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => {
                  addSynonym(w.id, result.typed.toLowerCase())
                  if (undo.current) {
                    undo.current()
                    const learned = recordAnswer(w.id, w.level, true, hint)
                    if (learned) setScore((x) => ({ ...x, learned: [...x.learned, w] }))
                  }
                  setResult({ ...result, ok: true, reason: 'Twój synonim został zapisany.', learned: false })
                }}>Moja odpowiedź też pasuje</button>
              )}
              {!s.prog[w.id]?.learned && !marked && (
                <button class="btn" type="button" onPointerDown={keep} onMouseDown={keep} onClick={() => {
                  setKnown(w.id)
                  setMarked(true)
                  setQueue((q) => q.filter((x, n) => n <= i || x.word.id !== w.id))
                }}>Już to znam</button>
              )}
              <button class="btn ghost" type="button" aria-label="Więcej o słowie: ukryj lub zgłoś błąd" onClick={() => setSheet(true)}>⋯</button>
            </div>
            {marked && <p class="small" role="status">Przeniesione do nauczonych. Wróci za 2–4 tygodnie.</p>}
          </div>
        )}
      </form>
      {sheet && <WordSheet word={w} onClose={() => setSheet(false)} />}
      <p class="sr" aria-live="polite">{`${queue.length - i} ${plural(queue.length - i, 'pytanie', 'pytania', 'pytań')} do końca`}</p>
    </main>
  )
}
