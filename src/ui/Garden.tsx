/** Ogród: każdy kwiat to nauczone słowo, każdy kiełek to słowo w nauce. */
const PETALS = ['#E58F74', '#E9B44C', '#C9728F', '#F2C4B0', '#9A86B8']
const SLOTS = Array.from({ length: 36 }, (_, i) => {
  const row = i % 3
  const col = (i * 17) % 36
  return { x: 16 + col * 10.3, y: 126 + row * 18 + ((col * 7) % 6), s: 0.74 + row * 0.16, c: PETALS[(i * 2 + row) % PETALS.length] }
})

export function Garden({ flowers, sprouts }: { flowers: number; sprouts: number }) {
  const f = Math.min(flowers, SLOTS.length)
  const total = Math.min(f + sprouts, SLOTS.length)
  const plants = SLOTS.slice(0, total).map((p, i) => ({ ...p, flower: i < f })).sort((a, b) => a.y - b.y)
  return (
    <svg class="garden" viewBox="0 0 390 180" preserveAspectRatio="xMidYMax slice" role="img" aria-label={`Ogród: kwiaty ${flowers}, kiełki ${sprouts}`}>
      <rect width="390" height="180" class="g-sky" />
      <circle cx="318" cy="46" r="23" class="g-sun" />
      <path d="M0 110 Q70 66 150 100 T300 92 T390 104 V180 H0Z" class="g-hill1" />
      <path d="M0 126 Q90 96 190 122 T390 116 V180 H0Z" class="g-hill2" />
      {plants.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
          {p.flower ? (
            <>
              <path d="M0 0 Q-2 -14 0 -27" class="g-stem" />
              <path d="M0 -8 Q9 -17 12 -9 Q7 -4 0 -8Z" class="g-leaf" />
              {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-34.5" rx="4.6" ry="6.6" fill={p.c} transform={`rotate(${a} 0 -28)`} />)}
              <circle cx="0" cy="-28" r="3.6" fill="#FFF3D6" />
            </>
          ) : (
            <>
              <path d="M0 0 V-10" class="g-stem" />
              <path d="M0 -9 Q-9 -17 -11 -8 Q-6 -4 0 -9Z M0 -9 Q9 -19 11 -10 Q6 -5 0 -9Z" class="g-leaf" />
            </>
          )}
        </g>
      ))}
    </svg>
  )
}
