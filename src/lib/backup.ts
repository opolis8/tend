// Backup safety: track the last export and nudge gently after two weeks.
// Stored in its own localStorage key so it never enters exported data.

import { exportJson } from './io'
import type { TendState } from './model'

export const BACKUP_INTERVAL_DAYS = 14
const BACKUP_KEY = 'tend:backup:v1'
const DAY_MS = 24 * 60 * 60 * 1000

type BackupRecord = {
  /** When this browser started tracking backups. */
  since: string
  /** Last time a backup was downloaded or copied. */
  lastExport?: string
  /** The nudge stays hidden until this time. */
  snoozeUntil?: string
}

function readRecord(now: Date): BackupRecord {
  try {
    const raw = window.localStorage.getItem(BACKUP_KEY)
    if (raw) {
      const data = JSON.parse(raw) as Partial<BackupRecord>
      if (typeof data.since === 'string') {
        return {
          since: data.since,
          ...(typeof data.lastExport === 'string' ? { lastExport: data.lastExport } : {}),
          ...(typeof data.snoozeUntil === 'string' ? { snoozeUntil: data.snoozeUntil } : {}),
        }
      }
    }
  } catch {
    // Unreadable storage: start a fresh record for this session.
  }
  const fresh: BackupRecord = { since: now.toISOString() }
  writeRecord(fresh)
  return fresh
}

function writeRecord(record: BackupRecord): void {
  try {
    window.localStorage.setItem(BACKUP_KEY, JSON.stringify(record))
  } catch {
    // Private mode or full storage: the nudge still works for this session.
  }
}

function timeOf(value: string | undefined): number | null {
  if (!value) return null
  const time = Date.parse(value)
  return Number.isFinite(time) ? time : null
}

/** Whole days since the last backup, or since tracking began if none was made. */
export function daysSinceBackup(now: Date): number {
  const record = readRecord(now)
  const base = timeOf(record.lastExport) ?? timeOf(record.since) ?? now.getTime()
  return Math.max(0, Math.floor((now.getTime() - base) / DAY_MS))
}

/** True when a gentle backup nudge is due and was not put off. */
export function backupReminderDue(state: TendState, now: Date): boolean {
  if (state.habits.length === 0) return false
  const record = readRecord(now)
  const snooze = timeOf(record.snoozeUntil)
  if (snooze !== null && now.getTime() < snooze) return false
  return daysSinceBackup(now) >= BACKUP_INTERVAL_DAYS
}

/** A short, friendly line for the data dialog. */
export function lastBackupLabel(now: Date): string {
  const record = readRecord(now)
  const last = timeOf(record.lastExport)
  if (last === null) return 'No backup yet. Save one to keep your garden safe.'
  const days = Math.max(0, Math.floor((now.getTime() - last) / DAY_MS))
  if (days === 0) return 'Last backup: today.'
  if (days === 1) return 'Last backup: yesterday.'
  return `Last backup: ${days} days ago.`
}

/** Remember that a backup was made. This also clears any put-off nudge. */
export function noteBackupDone(now: Date): void {
  const record = readRecord(now)
  writeRecord({ since: record.since, lastExport: now.toISOString() })
}

/** Hide the nudge for one day. */
export function snoozeBackupReminder(now: Date): void {
  const record = readRecord(now)
  writeRecord({ ...record, snoozeUntil: new Date(now.getTime() + DAY_MS).toISOString() })
}

/** Copy the backup text to the clipboard. Returns true on success. */
export async function copyExport(state: TendState, now: Date): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false
  try {
    await navigator.clipboard.writeText(exportJson(state))
    noteBackupDone(now)
    return true
  } catch {
    return false
  }
}
