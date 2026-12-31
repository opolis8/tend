// Phone calendar reminders. A habit reminder can be added to the phone's own
// calendar as a weekly event with an alarm. The phone rings even when Tend is
// closed, and there is no server involved.
import { todayKey } from './dates'
import { isArchived, type Habit } from './model'

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Escape text for an iCalendar text field. */
export function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function foldLine(line: string): string {
  // Calendar files want short lines. Long ones are split with a leading space.
  if (line.length <= 74) return line
  const parts: string[] = [line.slice(0, 74)]
  let rest = line.slice(74)
  while (rest.length > 0) {
    parts.push(` ${rest.slice(0, 73)}`)
    rest = rest.slice(73)
  }
  return parts.join('\r\n')
}

/**
 * Build a calendar file with one weekly reminder event per habit that has a
 * reminder time. Returns null when no habit has a reminder.
 */
export function remindersIcs(habits: Habit[], now: Date = new Date()): string | null {
  const today = todayKey()
  const day = today.replace(/-/g, '')
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const events: string[] = []

  for (const habit of habits) {
    if (!habit.reminderTime || isArchived(habit)) continue
    const [hours, minutes] = habit.reminderTime.split(':').map(Number)
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) continue
    const days = habit.days.length > 0 ? habit.days : [0, 1, 2, 3, 4, 5, 6]
    const byDay = days.map((weekday) => ICS_DAYS[weekday]).join(',')
    const title = `Tend: ${habit.name}`
    const lines = [
      'BEGIN:VEVENT',
      `UID:tend-reminder-${habit.id}@tend`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${pad(hours)}${pad(minutes)}00`,
      'DURATION:PT15M',
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${escapeIcs(title)}`,
      `DESCRIPTION:${escapeIcs(`Tiny step: ${habit.tiny}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(title)}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
    ]
    events.push(lines.map(foldLine).join('\r\n'))
  }

  if (events.length === 0) return null
  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tend//Reminders//EN',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ]
  return `${calendar.join('\r\n')}\r\n`
}

/** Download a calendar file for the habits that have a reminder time. */
export function downloadRemindersIcs(habits: Habit[]): boolean {
  const text = remindersIcs(habits)
  if (!text) return false
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'tend-reminders.ics'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
