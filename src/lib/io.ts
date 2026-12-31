// JSON backup helpers. The export is the state plus a small header, so it
// round-trips cleanly and older exports remain readable.

import { APP_NAME, normalizeState, type TendState } from './model'
import { todayKey } from './dates'

export const EXPORT_FORMAT = 'tend-export'
export const EXPORT_VERSION = 1
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024

export function exportJson(state: TendState): string {
  return JSON.stringify(
    {
      format: EXPORT_FORMAT,
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      habits: state.habits,
      checkins: state.checkins,
      energyByDate: state.energyByDate,
      notesByDate: state.notesByDate ?? {},
    },
    null,
    2,
  )
}

/** Download the current garden as `tend-YYYY-MM-DD.json`. */
export function downloadExport(state: TendState): void {
  const blob = new Blob([exportJson(state)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${APP_NAME.toLowerCase()}-${todayKey()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Parse and validate an import. Throws an Error with a readable message. */
export function parseImport(text: string): TendState {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  return normalizeState(raw)
}
