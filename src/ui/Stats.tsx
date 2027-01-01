import { useState } from 'preact/hooks'
import { LEVELS } from '../config'
import { dayNumber } from '../lib/srs'
import { plural, streak, useStore } from '../lib/store'
import { WORDS } from '../lib/words'

const label = (d: number, long = false) =>
  new Date(d * 864e5).toLocaleDateString('pl-PL', long ? { day: 'numeric', month: 'long', timeZone: 'UTC' } : { day: 'numeric', timeZone: 'UTC' })

export function Stats() {
  const s = useStore()
  const today = dayNumber()
  const [sel, setSel] = useState(today)
  const days = Array.from({ length: 14 }, (_, i) => today - 13 + i)
  const max = Math.max(s.settings.goal, ...days.map((d) => s.days[d]?.[0] ?? 0))
  const all = Object.values(s.days).reduce((a, [n, ok]) => [a[0] + n, a[1] + ok], [0, 0])
  const learned = Object.values(s.prog).filter((p) => p.learned).length
  const run = streak(s.days, today)
  const [sn, sok] = s.days[sel] ?? [0, 0]

  return (
    <div class="page">
      <h1>Postępy</h1>
      <dl class="tiles">
        <div><dt>Nauczone słowa</dt><dd>{learned}</dd></div>
        <div><dt>W nauce</dt><dd>{Object.keys(s.prog).length - learned}</dd></div>
        <div><dt>Dni z rzędu</dt><dd>{run}</dd></div>
        <div><dt>Skuteczność</dt><dd>{all[0] ? `${Math.round((all[1] / all[0]) * 100)}%` : '–'}</dd></div>
      </dl>

      <section class="card">
        <h2>Odpowiedzi w ostatnich 14 dniach</h2>
        <p class="small" role="status">{label(sel, true)}: {sn} {plural(sn, 'odpowiedź', 'odpowiedzi', 'odpowiedzi')}{sn > 0 && `, w tym ${sok} ${plural(sok, 'poprawna', 'poprawne', 'poprawnych')}`}</p>
        <div class="chart">
          <div class="goal-line" style={{ bottom: `${(s.settings.goal / max) * 120 + 22}px` }}><span>cel {s.settings.goal}</span></div>
          {days.map((d) => {
            const [n, ok] = s.days[d] ?? [0, 0]
            return (
              <button key={d} class={sel === d ? 'on' : ''} aria-label={`${label(d, true)}: odpowiedzi ${n}, poprawne ${ok}`} onClick={() => setSel(d)} onPointerEnter={() => setSel(d)} onFocus={() => setSel(d)}>
                <i style={{ height: `${(n / max) * 120}px` }} /><span>{label(d)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section class="card">
        <h2>Poziomy</h2>
        <p class="legend"><span><i class="k1" /> nauczone</span><span><i class="k2" /> w nauce</span></p>
        {LEVELS.map((l) => {
          const w = WORDS.filter((x) => x.level === l)
          const a = w.filter((x) => s.prog[x.id]?.learned).length
          const b = w.filter((x) => s.prog[x.id]).length - a
          return (
            <div class="lvl-row" key={l}>
              <b>{l}</b>
              <div class="meter" role="img" aria-label={`${l}: nauczone ${a}, w nauce ${b}, razem ${w.length}`}>
                {a > 0 && <i class="k1" style={{ width: `${(a / w.length) * 100}%` }} />}{b > 0 && <i class="k2" style={{ width: `${(b / w.length) * 100}%` }} />}
              </div>
              <span>{a} z {w.length}</span>
            </div>
          )
        })}
      </section>
    </div>
  )
}
