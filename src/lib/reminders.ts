// Gentle reminders. A habit can carry an optional reminder time (HH:MM).
// While Tend is open, a small ticker checks for habits whose time has come,
// are due today and are not yet tended. It shows a browser notification when
// the user has allowed them, and returns the habits so the app can show a
// gentle in-app note otherwise. There is no server and no push service.
import type { DateKey } from './dates'
import { toKey } from './dates'
import { getCheckin, isDue, isReminderTime, type Habit, type TendState } from './model'

const LOG_KEY = 'tend:reminders:v1'
const SETTINGS_KEY = 'tend:reminder-settings:v1'

/** How long a snoozed reminder waits before it can nudge again. */
export const SNOOZE_MS = 30 * 60 * 1000

export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

/**
 * habit id -> date key of the last reminder shown for that habit.
 * A snoozed habit holds an ISO time instead, until that time has passed.
 */
export type ReminderLog = Record<string, string>

export type ReminderSettings = {
  /** When true, no nudges are shown between quietFrom and quietTo. */
  quietOn: boolean
  quietFrom: string
  quietTo: string
}

const DEFAULT_SETTINGS: ReminderSettings = { quietOn: false, quietFrom: '21:00', quietTo: '07:00' }

export function loadReminderSettings(): ReminderSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const data = JSON.parse(raw) as Partial<ReminderSettings>
    return {
      quietOn: data.quietOn === true,
      quietFrom: isReminderTime(data.quietFrom) ? data.quietFrom : DEFAULT_SETTINGS.quietFrom,
      quietTo: isReminderTime(data.quietTo) ? data.quietTo : DEFAULT_SETTINGS.quietTo,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveReminderSettings(next: ReminderSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  } catch {
    // Storage may be unavailable; the setting still works for this session.
  }
}

/** True when the clock is inside quiet hours. Handles ranges across midnight. */
export function isQuietAt(now: Date, settings: ReminderSettings): boolean {
  if (!settings.quietOn) return false
  const clock = localTimeValue(now)
  if (settings.quietFrom === settings.quietTo) return false
  if (settings.quietFrom < settings.quietTo) {
    return clock >= settings.quietFrom && clock < settings.quietTo
  }
  return clock >= settings.quietFrom || clock < settings.quietTo
}

export function notificationPermission(): PermissionState {
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.permission
}

export async function askNotificationPermission(): Promise<PermissionState> {
  if (typeof Notification === 'undefined') return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

export function loadReminderLog(): ReminderLog {
  const empty: ReminderLog = {}
  if (typeof window === 'undefined') return empty
  try {
    const raw = window.localStorage.getItem(LOG_KEY)
    if (!raw) return empty
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty
    const log: ReminderLog = {}
    for (const [habitId, date] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof date === 'string') log[habitId] = date
    }
    return log
  } catch {
    return empty
  }
}

/** True when the log says this habit was already nudged, or is snoozed. */
function isLogged(entry: string | undefined, today: DateKey, now: Date): boolean {
  if (!entry) return false
  if (entry === today) return true
  if (entry.includes('T')) return Date.parse(entry) > now.getTime()
  return false
}

/** Hold nudges for one habit for 30 minutes. */
export function snoozeHabit(log: ReminderLog, habitId: string, now: Date): ReminderLog {
  const next = { ...log, [habitId]: new Date(now.getTime() + SNOOZE_MS).toISOString() }
  saveReminderLog(next)
  return next
}

export function saveReminderLog(log: ReminderLog): void {
  try {
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log))
  } catch {
    // Storage may be unavailable; reminders still work for this session.
  }
}

export function localTimeValue(now: Date): string {
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

/** "08:30" -> "8:30 AM" in the user's own locale. */
export function formatReminderTime(value: string): string {
  const [hours, minutes] = value.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value
  const date = new Date(2000, 0, 1, hours, minutes)
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** Habits that should get a gentle nudge right now and are not yet logged. */
export function dueReminders(state: TendState, now: Date, log: ReminderLog): Habit[] {
  if (isQuietAt(now, loadReminderSettings())) return []
  const today = toKey(now)
  const clock = localTimeValue(now)
  const due: Habit[] = []
  for (const habit of state.habits) {
    if (!habit.reminderTime) continue
    if (!isDue(habit, today)) continue
    if (getCheckin(state, today, habit.id)) continue
    if (habit.reminderTime > clock) continue
    if (isLogged(log[habit.id], today, now)) continue
    due.push(habit)
  }
  return due
}

export function reminderBody(habit: Habit): string {
  return `${habit.name} — ${habit.tiny}`
}

/**
 * Show one browser notification for a habit. Uses the service worker when it
 * is available (needed on most phones) and falls back to the Notification API.
 * Returns false when notifications are not allowed or not supported.
 */
export async function showHabitReminder(habit: Habit): Promise<boolean> {
  if (notificationPermission() !== 'granted') return false
  const title = 'A gentle nudge from Tend'
  const options: NotificationOptions = {
    body: reminderBody(habit),
    tag: `tend-reminder-${habit.id}`,
    icon: `${import.meta.env.BASE_URL}icon.svg`,
    badge: `${import.meta.env.BASE_URL}icon.svg`,
  }
  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration()
      if (registration) {
        await registration.showNotification(title, options)
        return true
      }
    }
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}
