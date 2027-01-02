import {
  BookOpen,
  Brain,
  Coffee,
  Droplets,
  Footprints,
  HeartPulse,
  Leaf,
  Moon,
  Music,
  PenLine,
  Salad,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { addDays, fromKey, isValidKey, lastNDays, todayKey, weekGrid, type DateKey } from './dates'

export const APP_NAME = 'Tend'
export const STORAGE_KEY = 'tend:v1'

/* -------------------------------------------------------------------------- */
/* Look and feel options                                                      */
/* -------------------------------------------------------------------------- */

export const ICON_OPTIONS = [
  { id: 'leaf', label: 'Leaf' },
  { id: 'book', label: 'Book' },
  { id: 'water', label: 'Water' },
  { id: 'sun', label: 'Sun' },
  { id: 'steps', label: 'Footsteps' },
  { id: 'heart', label: 'Heart' },
  { id: 'pen', label: 'Pen' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'moon', label: 'Moon' },
  { id: 'music', label: 'Music' },
  { id: 'mind', label: 'Mind' },
  { id: 'salad', label: 'Salad' },
] as const

export type IconName = (typeof ICON_OPTIONS)[number]['id']

export const ICON_MAP: Record<IconName, LucideIcon> = {
  leaf: Leaf,
  book: BookOpen,
  water: Droplets,
  sun: Sun,
  steps: Footprints,
  heart: HeartPulse,
  pen: PenLine,
  coffee: Coffee,
  moon: Moon,
  music: Music,
  mind: Brain,
  salad: Salad,
}

export const COLOR_OPTIONS = [
  { value: '#3F6B50', label: 'Moss green' },
  { value: '#C9663F', label: 'Terracotta' },
  { value: '#D39A2F', label: 'Marigold' },
  { value: '#3C8C8A', label: 'River teal' },
  { value: '#8A5D84', label: 'Plum' },
  { value: '#4D74A8', label: 'Cornflower' },
  { value: '#C4596E', label: 'Rose' },
  { value: '#778246', label: 'Olive' },
] as const

export const DEFAULT_ICON: IconName = 'leaf'
export const DEFAULT_COLOR: string = COLOR_OPTIONS[1].value

export const ENERGY_OPTIONS = [
  { id: 'low', label: 'Low', hint: 'tiny steps are plenty' },
  { id: 'steady', label: 'Steady', hint: 'one step at a time' },
  { id: 'bright', label: 'Bright', hint: 'ready to stretch' },
] as const

export type Energy = (typeof ENERGY_OPTIONS)[number]['id']

export const STAGE_LABELS = ['Seed', 'Sprout', 'Leafing', 'Budding', 'Blooming', 'Flourishing'] as const

export const PLANT_KINDS = ['flower', 'herb', 'vine', 'tree', 'sunflower', 'cactus', 'fern', 'berry'] as const

export type PlantKind = (typeof PLANT_KINDS)[number]

export const PLANT_KIND_LABELS: Record<PlantKind, string> = {
  flower: 'Flower',
  herb: 'Herb',
  vine: 'Vine',
  tree: 'Tree',
  sunflower: 'Sunflower',
  cactus: 'Cactus',
  fern: 'Fern',
  berry: 'Berry bush',
}

/** Each habit icon picks the kind of plant that grows from it by default. */
const PLANT_KIND_BY_ICON: Record<IconName, PlantKind> = {
  leaf: 'herb',
  book: 'tree',
  water: 'vine',
  sun: 'flower',
  steps: 'vine',
  heart: 'vine',
  pen: 'tree',
  coffee: 'herb',
  moon: 'herb',
  music: 'tree',
  mind: 'tree',
  salad: 'herb',
}

export function plantKindFor(icon: IconName): PlantKind {
  return PLANT_KIND_BY_ICON[icon]
}

/** The plant a habit grows: the chosen kind, or the icon default for older data. */
export function habitPlantKind(habit: Pick<Habit, 'icon' | 'plant'>): PlantKind {
  return habit.plant ?? plantKindFor(habit.icon)
}

/* -------------------------------------------------------------------------- */
/* Schedule labels                                                            */
/* -------------------------------------------------------------------------- */

/** Monday-first order for pickers and charts. */
export const SCHEDULE_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const WEEKDAY_NARROW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
export const WEEKDAYS = [1, 2, 3, 4, 5]
export const WEEKENDS = [0, 6]

/* -------------------------------------------------------------------------- */
/* Data shapes                                                                */
/* -------------------------------------------------------------------------- */

export type Checkin = 'full' | 'tiny'

export type Habit = {
  id: string
  name: string
  tiny: string
  icon: IconName
  color: string
  /** Chosen plant kind. Older saves have none and use the icon default. */
  plant?: PlantKind
  /** Weekday numbers, 0 = Sunday … 6 = Saturday. */
  days: number[]
  /** Optional gentle reminder time as HH:MM in the user's local clock. */
  reminderTime?: string
  /** First day of a planned rest, inclusive. */
  pausedFrom?: DateKey
  /** Last day of a planned rest, inclusive. */
  pausedUntil?: DateKey
  /** Day the habit was put away. History before this day still counts. */
  archivedOn?: DateKey
  /** When the habit was last edited. Helps sync keep the newer edit. */
  updatedAt?: string
  createdOn: DateKey
}

export type TendState = {
  habits: Habit[]
  /** date -> habit id -> full or tiny */
  checkins: Record<string, Partial<Record<string, Checkin>>>
  /** date -> chosen energy level */
  energyByDate: Record<string, Energy>
  /** date -> one short line about that day */
  notesByDate: Record<string, string>
}

/* -------------------------------------------------------------------------- */
/* Validation and storage                                                     */
/* -------------------------------------------------------------------------- */

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function sanitizeText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && ICON_OPTIONS.some((option) => option.id === value)
}

function isPlantKind(value: unknown): value is PlantKind {
  return typeof value === 'string' && (PLANT_KINDS as readonly string[]).includes(value)
}

function isColor(value: unknown): value is string {
  return typeof value === 'string' && COLOR_OPTIONS.some((option) => option.value === value)
}

function isEnergy(value: unknown): value is Energy {
  return value === 'low' || value === 'steady' || value === 'bright'
}

const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export function isReminderTime(value: unknown): value is string {
  return typeof value === 'string' && REMINDER_TIME_PATTERN.test(value)
}

function normalizeDays(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  const picked = new Set<number>()
  for (const day of value) {
    if (typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6) picked.add(day)
  }
  return SCHEDULE_ORDER.filter((day) => picked.has(day))
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Validate any saved or imported object and return a clean state.
 * Throws a readable error when the file is not a Tend backup at all.
 */
export function normalizeState(raw: unknown): TendState {
  const record = asRecord(raw)
  if (!record || !Array.isArray(record.habits)) {
    throw new Error('This file does not look like a Tend backup.')
  }

  const habits: Habit[] = []
  const seenIds = new Set<string>()

  for (const entry of record.habits) {
    const item = asRecord(entry)
    if (!item) continue
    const name = sanitizeText(item.name, 36)
    if (!name) continue

    let id = sanitizeText(item.id, 80) || newId()
    if (seenIds.has(id)) id = newId()
    seenIds.add(id)

    const days = normalizeDays(item.days)
    habits.push({
      id,
      name,
      tiny: sanitizeText(item.tiny, 60) || 'Show up, gently',
      icon: isIconName(item.icon) ? item.icon : DEFAULT_ICON,
      color: isColor(item.color) ? item.color : DEFAULT_COLOR,
      ...(isPlantKind(item.plant) ? { plant: item.plant } : {}),
      days: days.length > 0 ? days : [...ALL_DAYS],
      ...(isReminderTime(item.reminderTime) ? { reminderTime: item.reminderTime } : {}),
      ...(isValidKey(item.pausedFrom) && isValidKey(item.pausedUntil) && item.pausedFrom <= item.pausedUntil
        ? { pausedFrom: item.pausedFrom, pausedUntil: item.pausedUntil }
        : {}),
      ...(isValidKey(item.archivedOn) ? { archivedOn: item.archivedOn } : {}),
      ...(typeof item.updatedAt === 'string' && item.updatedAt.length <= 40 ? { updatedAt: item.updatedAt } : {}),
      createdOn: isValidKey(item.createdOn) ? item.createdOn : todayKey(),
    })
  }

  const checkins: TendState['checkins'] = {}
  const rawCheckins = asRecord(record.checkins)
  if (rawCheckins) {
    for (const [date, rawDay] of Object.entries(rawCheckins)) {
      if (!isValidKey(date)) continue
      const dayRecord = asRecord(rawDay)
      if (!dayRecord) continue
      const day: Partial<Record<string, Checkin>> = {}
      for (const [habitId, value] of Object.entries(dayRecord)) {
        if (seenIds.has(habitId) && (value === 'full' || value === 'tiny')) day[habitId] = value
      }
      if (Object.keys(day).length > 0) checkins[date] = day
    }
  }

  const energyByDate: Record<string, Energy> = {}
  const rawEnergy = asRecord(record.energyByDate)
  if (rawEnergy) {
    for (const [date, value] of Object.entries(rawEnergy)) {
      if (isValidKey(date) && isEnergy(value)) energyByDate[date] = value
    }
  }

  const notesByDate: Record<string, string> = {}
  const rawNotes = asRecord(record.notesByDate)
  if (rawNotes) {
    for (const [date, value] of Object.entries(rawNotes)) {
      if (isValidKey(date) && typeof value === 'string') {
        const line = value.trim().slice(0, 140)
        if (line) notesByDate[date] = line
      }
    }
  }

  return { habits, checkins, energyByDate, notesByDate }
}

export function createEmptyState(): TendState {
  return { habits: [], checkins: {}, energyByDate: {}, notesByDate: {} }
}

/** A lived-in sample garden relative to today, so the app never opens blank. */
export function createSeedState(today: DateKey): TendState {
  let state: TendState = {
    habits: [
      {
        id: 'seed-read',
        name: 'Read before bed',
        tiny: 'Read one page',
        icon: 'book',
        color: '#C9663F',
        days: [...ALL_DAYS],
        createdOn: addDays(today, -35),
      },
      {
        id: 'seed-stretch',
        name: 'Morning stretch',
        tiny: 'Reach for the sky',
        icon: 'sun',
        color: '#D39A2F',
        days: [...WEEKDAYS],
        createdOn: addDays(today, -35),
      },
      {
        id: 'seed-water',
        name: 'Drink more water',
        tiny: 'One full glass',
        icon: 'water',
        color: '#3C8C8A',
        days: [...ALL_DAYS],
        createdOn: addDays(today, -35),
      },
    ],
    checkins: {},
    energyByDate: { [today]: 'steady' },
    notesByDate: {},
  }

  for (let ago = 35; ago >= 1; ago -= 1) {
    const date = addDays(today, -ago)
    const weekday = fromKey(date).getDay()

    if (ago % 9 !== 0) {
      state = setCheckinIn(state, date, 'seed-read', ago % 5 === 0 ? 'tiny' : 'full')
    }
    if (weekday >= 1 && weekday <= 5 && ago % 8 !== 0) {
      state = setCheckinIn(state, date, 'seed-stretch', ago % 6 === 0 ? 'tiny' : 'full')
    }
    if (ago % 11 !== 0) {
      state = setCheckinIn(state, date, 'seed-water', ago % 4 === 0 ? 'tiny' : 'full')
    }
  }

  // Leave two of today's three habits open so there is something to tend.
  state = setCheckinIn(state, today, 'seed-read', 'full')
  state = setCheckinIn(state, today, 'seed-water', 'tiny')
  return state
}

export function loadState(): TendState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) return normalizeState(JSON.parse(raw))
    } catch {
      // Corrupt or unavailable storage falls back to the sample garden.
    }
  }
  return createSeedState(todayKey())
}

export function saveState(state: TendState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or full storage: the app still works for this session.
  }
}

/* -------------------------------------------------------------------------- */
/* Selecting and updating                                                     */
/* -------------------------------------------------------------------------- */

export function isArchived(habit: Habit): boolean {
  return typeof habit.archivedOn === 'string'
}

/** True on days inside a planned rest. Paused days are not due. */
export function isPausedOn(habit: Habit, date: DateKey): boolean {
  return (
    typeof habit.pausedFrom === 'string' &&
    typeof habit.pausedUntil === 'string' &&
    date >= habit.pausedFrom &&
    date <= habit.pausedUntil
  )
}

export function isDue(habit: Habit, date: DateKey): boolean {
  if (date < habit.createdOn) return false
  if (!habit.days.includes(fromKey(date).getDay())) return false
  if (isPausedOn(habit, date)) return false
  if (habit.archivedOn && date >= habit.archivedOn) return false
  return true
}

export function getCheckin(state: TendState, date: DateKey, habitId: string): Checkin | null {
  return state.checkins[date]?.[habitId] ?? null
}

export function setCheckinIn(state: TendState, date: DateKey, habitId: string, value: Checkin | null): TendState {
  const day: Partial<Record<string, Checkin>> = { ...(state.checkins[date] ?? {}) }
  if (value) day[habitId] = value
  else delete day[habitId]

  const checkins = { ...state.checkins }
  if (Object.keys(day).length > 0) checkins[date] = day
  else delete checkins[date]

  return { ...state, checkins }
}

/** The one-line note for a day, or an empty string. */
export function noteForDate(state: TendState, date: DateKey): string {
  return state.notesByDate?.[date] ?? ''
}

/** Save or clear the one-line note for a day. */
export function setNoteIn(state: TendState, date: DateKey, text: string): TendState {
  // Keep the text as typed, so a space at the end is not lost while typing.
  const line = text.slice(0, 140)
  const notesByDate = { ...(state.notesByDate ?? {}) }
  if (line.trim()) notesByDate[date] = line
  else delete notesByDate[date]
  return { ...state, notesByDate }
}

export function removeHabitFrom(state: TendState, habitId: string): TendState {
  const checkins: TendState['checkins'] = {}
  for (const [date, day] of Object.entries(state.checkins)) {
    if (!(habitId in day)) {
      checkins[date] = day
      continue
    }
    const rest: Partial<Record<string, Checkin>> = { ...day }
    delete rest[habitId]
    if (Object.keys(rest).length > 0) checkins[date] = rest
  }
  return { ...state, habits: state.habits.filter((habit) => habit.id !== habitId), checkins }
}

/* -------------------------------------------------------------------------- */
/* Insights                                                                   */
/* -------------------------------------------------------------------------- */

export const TINY_CREDIT = 0.6

export type DaySummary = {
  due: number
  full: number
  tiny: number
  done: number
  /** Weighted care ratio, 0..1. A tiny step earns 60% of a full one. */
  ratio: number
}

export function daySummary(state: TendState, date: DateKey): DaySummary {
  let due = 0
  let full = 0
  let tiny = 0
  for (const habit of state.habits) {
    if (!isDue(habit, date)) continue
    due += 1
    const value = getCheckin(state, date, habit.id)
    if (value === 'full') full += 1
    else if (value === 'tiny') tiny += 1
  }
  const earned = full + tiny * TINY_CREDIT
  return { due, full, tiny, done: full + tiny, ratio: due === 0 ? 0 : earned / due }
}

/** Weighted consistency over the last 30 days across all habits. */
export function overallVitality(state: TendState, endKey: DateKey): number {
  let due = 0
  let earned = 0
  for (const date of lastNDays(endKey, 30)) {
    for (const habit of state.habits) {
      if (!isDue(habit, date)) continue
      due += 1
      const value = getCheckin(state, date, habit.id)
      if (value === 'full') earned += 1
      else if (value === 'tiny') earned += TINY_CREDIT
    }
  }
  return due === 0 ? 0 : Math.round((earned / due) * 100)
}

/** Weighted consistency for one habit over the last 30 days. */
export function habitVitality(state: TendState, habit: Habit, endKey: DateKey): number {
  let due = 0
  let earned = 0
  for (const date of lastNDays(endKey, 30)) {
    if (!isDue(habit, date)) continue
    due += 1
    const value = getCheckin(state, date, habit.id)
    if (value === 'full') earned += 1
    else if (value === 'tiny') earned += TINY_CREDIT
  }
  return due === 0 ? 0 : Math.round((earned / due) * 100)
}

/** All-time care points: full steps are 1, tiny steps are 0.5. */
export function habitCarePoints(state: TendState, habitId: string): number {
  let points = 0
  for (const day of Object.values(state.checkins)) {
    const value = day[habitId]
    if (value === 'full') points += 1
    else if (value === 'tiny') points += 0.5
  }
  return points
}

const STAGE_THRESHOLDS = [0, 1, 5, 12, 22, 36]

export function plantStage(points: number): number {
  let stage = 0
  for (let index = 0; index < STAGE_THRESHOLDS.length; index += 1) {
    if (points >= STAGE_THRESHOLDS[index]) stage = index
  }
  return stage
}

export type PlantProgress = {
  stage: number
  /** Next stage number, or null when the plant is fully grown. */
  nextStage: number | null
  nextLabel: string | null
  /** Care points needed for the next stage, or null when fully grown. */
  target: number | null
  /** How far the plant is from the last stage break to the next, 0..1. */
  ratio: number
}

/** Progress from the current plant stage to the next one. */
export function plantProgress(points: number): PlantProgress {
  const stage = plantStage(points)
  const nextStage = stage >= STAGE_LABELS.length - 1 ? null : stage + 1
  if (nextStage === null) {
    return { stage, nextStage: null, nextLabel: null, target: null, ratio: 1 }
  }
  const from = STAGE_THRESHOLDS[stage]
  const target = STAGE_THRESHOLDS[nextStage]
  return {
    stage,
    nextStage,
    nextLabel: STAGE_LABELS[nextStage],
    target,
    ratio: Math.max(0, Math.min(1, (points - from) / (target - from))),
  }
}

export function habitWindowStats(
  state: TendState,
  habit: Habit,
  endKey: DateKey,
  days: number,
): { due: number; done: number } {
  let due = 0
  let done = 0
  for (const date of lastNDays(endKey, days)) {
    if (!isDue(habit, date)) continue
    due += 1
    if (getCheckin(state, date, habit.id)) done += 1
  }
  return { due, done }
}

export function careTotals(state: TendState, endKey: DateKey, days: number): { full: number; tiny: number } {
  let full = 0
  let tiny = 0
  for (const date of lastNDays(endKey, days)) {
    for (const habit of state.habits) {
      if (!isDue(habit, date)) continue
      const value = getCheckin(state, date, habit.id)
      if (value === 'full') full += 1
      else if (value === 'tiny') tiny += 1
    }
  }
  return { full, tiny }
}

export function bestHabit(state: TendState, endKey: DateKey): { habit: Habit; vitality: number } | null {
  let best: { habit: Habit; vitality: number } | null = null
  for (const habit of state.habits) {
    const vitality = habitVitality(state, habit, endKey)
    if (vitality > (best?.vitality ?? 0)) best = { habit, vitality }
  }
  return best
}

export type WeekReview = {
  due: number
  done: number
  full: number
  tiny: number
  /** The day with the highest share of tending, if any day had a check-in. */
  bestDay: { date: DateKey; ratio: number } | null
  /** The day with the lowest share of tending, only when it was not perfect. */
  hardDay: { date: DateKey; ratio: number } | null
  /** Habits that missed at least one due day this week, most misses first. */
  slipped: { habit: Habit; missed: number }[]
}

/** A simple look back at the last seven days, ending at `endKey`. */
export function weekReview(state: TendState, endKey: DateKey): WeekReview {
  let due = 0
  let done = 0
  let full = 0
  let tiny = 0
  let bestDay: WeekReview['bestDay'] = null
  let hardDay: WeekReview['hardDay'] = null

  for (const date of lastNDays(endKey, 7)) {
    const day = daySummary(state, date)
    due += day.due
    done += day.done
    full += day.full
    tiny += day.tiny
    if (day.due === 0) continue
    const ratio = day.ratio
    if (day.done > 0 && (bestDay === null || ratio > bestDay.ratio)) bestDay = { date, ratio }
    if (ratio < 1 && (hardDay === null || ratio < hardDay.ratio)) hardDay = { date, ratio }
  }

  const slipped: WeekReview['slipped'] = []
  for (const habit of state.habits) {
    const stats = habitWindowStats(state, habit, endKey, 7)
    const missed = stats.due - stats.done
    if (missed > 0) slipped.push({ habit, missed })
  }
  slipped.sort((first, second) => second.missed - first.missed)

  return { due, done, full, tiny, bestDay, hardDay, slipped }
}

export type WeekdayScore = {
  weekday: number
  label: string
  /** Weighted percentage, or null when nothing was due on that weekday. */
  score: number | null
}

/** Average weighted care for each weekday over the last `weeks` weeks. */
export function weekdayScores(state: TendState, endKey: DateKey, weeks = 4): WeekdayScore[] {
  const dueByDay = new Array<number>(7).fill(0)
  const earnedByDay = new Array<number>(7).fill(0)

  for (const date of lastNDays(endKey, weeks * 7)) {
    const weekday = fromKey(date).getDay()
    for (const habit of state.habits) {
      if (!isDue(habit, date)) continue
      dueByDay[weekday] += 1
      const value = getCheckin(state, date, habit.id)
      if (value === 'full') earnedByDay[weekday] += 1
      else if (value === 'tiny') earnedByDay[weekday] += TINY_CREDIT
    }
  }

  return ([1, 2, 3, 4, 5, 6, 0] as const).map((weekday) => ({
    weekday,
    label: WEEKDAY_SHORT[weekday],
    score: dueByDay[weekday] === 0 ? null : Math.round((earnedByDay[weekday] / dueByDay[weekday]) * 100),
  }))
}

/** Calendar cells for a habit's recent history. Future cells are null. */
export function habitTrace(
  state: TendState,
  habit: Habit,
  endKey: DateKey,
  weeks = 4,
): { date: DateKey | null; status: 'full' | 'tiny' | 'none' | 'off' }[][] {
  return weekGrid(endKey, weeks).map((week) =>
    week.map((date) => {
      if (!date) return { date: null, status: 'none' as const }
      if (!isDue(habit, date)) return { date, status: 'off' as const }
      const value = getCheckin(state, date, habit.id)
      return { date, status: value ?? ('none' as const) }
    }),
  )
}
