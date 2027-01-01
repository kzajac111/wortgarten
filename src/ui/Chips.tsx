export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div class="chips" role="group" aria-label={label}>
      {options.map(([id, name]) => {
        const on = value.includes(id)
        // ostatniej opcji nie da się wyłączyć, bo nie byłoby czego ćwiczyć
        return <button type="button" key={id} aria-pressed={on} class={on ? 'on' : ''} disabled={on && value.length === 1}
          onClick={() => onChange(options.map(([x]) => x).filter((x) => (x === id ? !on : value.includes(x))))}>{name}</button>
      })}
    </div>
  )
}

export function Segment<T extends string | number>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div class="segment" role="radiogroup" aria-label={label}>
      {options.map(([id, name]) => <button type="button" role="radio" key={id} aria-checked={value === id} class={value === id ? 'on' : ''} onClick={() => onChange(id)}>{name}</button>)}
    </div>
  )
}
