import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { CATEGORIES } from '../config'
import type { Word } from '../lib/parse'
import { dayNumber, DAYS_TO_LEARN } from '../lib/srs'
import { plural, resetWord, setKnown, toggleHidden, update, useStore } from '../lib/store'

export const Art = ({ a }: { a: string }) => <span class={`art ${a}`}>{a}</span>

export const German = ({ w }: { w: Word }) => (
  <span lang="de" class="german">
    {w.arts.map((a, i) => <>{i > 0 && '/'}<Art a={a} /></>)}{w.arts.length > 0 && ' '}{w.reflexive && 'sich '}{w.lemma}
  </span>
)

export function Forms({ w }: { w: Word }) {
  if (w.pos === 'noun') return <p class="forms" lang="de">{w.pluralOnly ? <span lang="pl">tylko liczba mnoga</span> : w.plural ? <>die {w.plural}</> : <span lang="pl">bez liczby mnogiej</span>}</p>
  if (w.pos === 'verb') return <p class="forms" lang="de">{w.praet}, {w.part}</p>
  return null
}

export const Sentence = ({ w, gap }: { w: Word; gap: ComponentChildren }) => <p class="sentence" lang="de">{w.before}{gap}{w.after}</p>

export function Tags({ w }: { w: Word }) {
  return <span class="tags"><span class="tag lvl">{w.level}</span><span class="tag">{CATEGORIES[w.cat].name}</span></span>
}

export function WordSheet({ word: w, onClose }: { word: Word; onClose: () => void }) {
  const s = useStore()
  const ref = useRef<HTMLDialogElement>(null)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  useEffect(() => ref.current?.showModal(), [])
  const p = s.prog[w.id]
  const hidden = s.hidden.includes(w.id)
  const inDays = p ? p.due - dayNumber() : 0
  const when = inDays <= 0 ? 'dziś' : inDays === 1 ? 'jutro' : `za ${inDays} ${plural(inDays, 'dzień', 'dni', 'dni')}`
  return (
    <dialog ref={ref} class="sheet" aria-label={w.id} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div class="sheet-in">
        <button class="x" aria-label="Zamknij" onClick={() => ref.current?.close()}>✕</button>
        <Tags w={w} />
        <h2>{w.emoji && <span aria-hidden="true">{w.emoji} </span>}<German w={w} /></h2>
        <Forms w={w} />
        <p class="meaning">{[...w.pl, ...(s.syn[w.id] ?? [])].join(', ')}</p>
        <Sentence w={w} gap={<b>{w.gap}</b>} />
        <p class="small">
          {!p ? 'Nowe słowo, jeszcze nie ćwiczone.' : p.learned ? `Nauczone 🌸 Następna powtórka: ${when}.` : `W nauce 🌱 Zaliczone dni: ${p.c} z ${DAYS_TO_LEARN}. Następna powtórka: ${when}.`}
          {p && ` Dobrze: ${p.ok}, źle: ${p.bad}.`}
        </p>
        <div class="row">
          {!p?.learned && <button class="btn" onClick={() => setKnown(w.id)}>Już to znam</button>}
          {p && <button class="btn" onClick={() => resetWord(w.id)}>Ucz od nowa</button>}
          <button class="btn" onClick={() => toggleHidden(w.id)}>{hidden ? 'Przywróć słowo' : 'Ukryj słowo'}</button>
        </div>
        <form class="report" onSubmit={(e) => {
          e.preventDefault()
          update((st) => ({ reports: [...st.reports, { id: w.id, note: note.trim() }] }))
          setSent(true)
        }}>
          {sent ? <p class="small" role="status">Zapisane. Listę błędów skopiujesz w ustawieniach.</p> : (
            <>
              <label for="note">Coś się nie zgadza?</label>
              <div class="row">
                <input id="note" value={note} onInput={(e) => setNote(e.currentTarget.value)} placeholder="Co poprawić" />
                <button class="btn" type="submit">Zgłoś błąd</button>
              </div>
            </>
          )}
        </form>
      </div>
    </dialog>
  )
}
