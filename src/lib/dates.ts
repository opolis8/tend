// Local-date helpers. Every date key is YYYY-MM-DD in the user's own timezone,
// so a check-in lands on the day the user actually sees.

export type DateKey = string

const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function toKey(date: Date): DateKey {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key: DateKey, amount: number): DateKey {
  const date = fromKey(key)
  date.setDate(date.getDate() + amount)
  return toKey(date)
}

export function todayKey(): DateKey {
  return toKey(new Date())
}

export function isValidKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !KEY_PATTERN.test(value)) return false
  return toKey(fromKey(value)) === value
}

/** The last `count` days, oldest first, ending at `endKey` (included). */
export function lastNDays(endKey: DateKey, count: number): DateKey[] {
  return Array.from({ length: count }, (_, index) => addDays(endKey, -(count - 1 - index)))
}

/**
 * A calendar grid ending in the week that contains `endKey`.
 * Weeks start on Monday. Future cells are null. Rows are weeks, oldest first.
 */
export function weekGrid(endKey: DateKey, weeks: number): (DateKey | null)[][] {
  const end = fromKey(endKey)
  const offsetFromMonday = (end.getDay() + 6) % 7
  const thisMonday = addDays(endKey, -offsetFromMonday)
  const firstMonday = addDays(thisMonday, -(weeks - 1) * 7)

  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const key = addDays(firstMonday, week * 7 + day)
      return key > endKey ? null : key
    }),
  )
}

export function formatFull(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatLong(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export function formatMonthDay(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function dayOfMonth(key: DateKey): number {
  return fromKey(key).getDate()
}

export function weekdayName(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-US', { weekday: 'long' })
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export type DayPhase = 'morning' | 'day' | 'dusk' | 'night'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

/** The season for the garden, in the user's local time. */
export function season(date: Date = new Date()): Season {
  const month = date.getMonth()
  if (month >= 2 && month <= 4) return 'spring'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'autumn'
  return 'winter'
}

/** The part of the day for the garden light, in the user's local time. */
export function dayPhase(date: Date = new Date()): DayPhase {
  const hour = date.getHours()
  if (hour >= 5 && hour < 9) return 'morning'
  if (hour >= 9 && hour < 17) return 'day'
  if (hour >= 17 && hour < 21) return 'dusk'
  return 'night'
}
