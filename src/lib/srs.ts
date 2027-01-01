/** Powtórki rozłożone w czasie. Dni liczone są jako numer dnia kalendarzowego (czas lokalny). */
export interface Prog {
  /** Liczba zaliczonych dni (0–4). */
  c: number
  learned: boolean
  /** Etap powtórek po nauczeniu. */
  r: number
  due: number
  /** Dzień ostatniego zaliczenia, aby jeden dzień liczył się tylko raz. */
  last: number
  ok: number
  bad: number
}

export const DAYS_TO_LEARN = 4
const LEARNING = [1, 1, 2, 4]
const REVIEW = [14, 30, 90, 180]

export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)

export const fresh = (today: number): Prog => ({ c: 0, learned: false, r: 0, due: today, last: -1, ok: 0, bad: 0 })

export function grade(prev: Prog | undefined, correct: boolean, hinted: boolean, today: number): Prog {
  const p = { ...(prev ?? fresh(today)) }
  if (!correct) {
    p.bad++
    p.c = p.learned ? 2 : Math.max(0, p.c - 1)
    p.learned = false
    p.r = 0
    p.due = today + 1
    return p
  }
  p.ok++
  if (p.due > today || p.last === today) return p
  if (hinted) {
    p.due = today + 1
    return p
  }
  p.last = today
  if (p.learned) {
    p.r = Math.min(p.r + 1, REVIEW.length - 1)
    p.due = today + REVIEW[p.r]
  } else {
    p.c++
    if (p.c >= DAYS_TO_LEARN) {
      p.learned = true
      p.r = 0
      p.due = today + REVIEW[0]
    } else p.due = today + LEARNING[p.c]
  }
  return p
}

/** „Już to znam”: od razu do nauczonych, z pierwszą powtórką rozrzuconą na 2–4 tygodnie. */
export const markKnown = (prev: Prog | undefined, today: number, rnd = Math.random): Prog => ({
  ...(prev ?? fresh(today)), c: DAYS_TO_LEARN, learned: true, r: 0, last: today, due: today + 14 + Math.floor(rnd() * 15),
})
