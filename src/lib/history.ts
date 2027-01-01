// Month-by-month history helpers for the Insights page. A month is a small
// grid of local date keys (Monday first) plus a few totals for the month.
import { fromKey, toKey, type DateKey } from './dates'
import { daySummary, noteForDate, type TendState } from './model'

export type MonthRef = {
  year: number
  /** 0 = January … 11 = December. */
  month: number
}

export function currentMonth(today: DateKey): MonthRef {
  const date = fromKey(today)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  const date = new Date(ref.year, ref.month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

/** Negative when a is earlier than b, 0 when the same month. */
export function compareMonth(a: MonthRef, b: MonthRef): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month)
}

export function monthLabel(ref: MonthRef): string {
  return new Date(ref.year, ref.month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/** Every date key in the month, oldest first. */
export function monthDates(ref: MonthRef): DateKey[] {
  const lastDay = new Date(ref.year, ref.month + 1, 0).getDate()
  return Array.from({ length: lastDay }, (_, index) => toKey(new Date(ref.year, ref.month, index + 1)))
}

/** Weeks of one month, Monday first. Cells outside the month are null. */
export function monthGrid(ref: MonthRef): (DateKey | null)[][] {
  const dates = monthDates(ref)
  const offset = (fromKey(dates[0]).getDay() + 6) % 7
  const rows = Math.ceil((offset + dates.length) / 7)
  const grid: (DateKey | null)[][] = []
  for (let row = 0; row < rows; row += 1) {
    const week: (DateKey | null)[] = []
    for (let col = 0; col < 7; col += 1) {
      const index = row * 7 + col - offset
      week.push(index >= 0 && index < dates.length ? dates[index] : null)
    }
    grid.push(week)
  }
  return grid
}

export type MonthTotals = {
  full: number
  tiny: number
  /** Days with at least one check-in. */
  tendingDays: number
  noteCount: number
}

export function monthTotals(state: TendState, ref: MonthRef): MonthTotals {
  let full = 0
  let tiny = 0
  let tendingDays = 0
  let noteCount = 0
  for (const date of monthDates(ref)) {
    const day = daySummary(state, date)
    full += day.full
    tiny += day.tiny
    if (day.done > 0) tendingDays += 1
    if (noteForDate(state, date)) noteCount += 1
  }
  return { full, tiny, tendingDays, noteCount }
}

export type MonthNote = { date: DateKey; text: string }

/** The one-line notes written in the month, oldest first. */
export function monthNotes(state: TendState, ref: MonthRef): MonthNote[] {
  const notes: MonthNote[] = []
  for (const date of monthDates(ref)) {
    const text = noteForDate(state, date)
    if (text) notes.push({ date, text })
  }
  return notes
}
