// Optional sync between devices. The server stores one encrypted blob per
// sync code and can never read it. The passphrase stays on the devices and
// never goes to the server.
// The sync code only names the stored file. The key comes from the passphrase.
import { normalizeState, type Habit, type TendState } from './model'

const META_KEY = 'tend:sync:v1'
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 16
const ITERATIONS = 150_000
const MAX_BLOB_CHARS = 700_000

const WORDS = [
  'acorn', 'alder', 'amber', 'basil', 'berry', 'birch', 'bloom', 'brook', 'cedar', 'clover', 'daisy', 'dawn',
  'earth', 'fern', 'field', 'flame', 'flint', 'forest', 'garden', 'grain', 'hazel', 'heather', 'holly', 'ivy',
  'juniper', 'lake', 'leaf', 'lilac', 'linden', 'lotus', 'maple', 'meadow', 'mint', 'moss', 'oak', 'olive',
  'orchard', 'pebble', 'petal', 'pine', 'plum', 'pond', 'rain', 'reed', 'river', 'root', 'rose', 'sage',
  'seed', 'soil', 'sparrow', 'spruce', 'stem', 'stone', 'sprout', 'sun', 'thistle', 'thorn', 'twig', 'willow',
] as const

export type SyncConfig = {
  /** 16 letters and digits that name the encrypted file on the server. */
  code: string
  /** Raw AES-GCM key, base64. Kept on this device only, never sent. */
  key: string
  /** Server version this device last agreed with. */
  version: number
  /** Hash of the local data that was last synced. */
  syncedHash: string
  /** Habit ids deleted on this device, with the time of the delete. */
  tombstones: Record<string, number>
}

export type SyncPayload = {
  state: TendState
  tombstones: Record<string, number>
}

export type SyncOutcome = 'same' | 'pushed' | 'pulled' | 'merged'

export type SyncResult = {
  config: SyncConfig
  /** The new local state when the other device had changes to bring in. */
  state: TendState | null
  outcome: SyncOutcome
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(text: string): Uint8Array {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function toBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

/** JSON with sorted keys, so equal data always gives the same text. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([first], [second]) => (first < second ? -1 : first > second ? 1 : 0))
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`
}

async function digestText(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function randomCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH)
  crypto.getRandomValues(bytes)
  let code = ''
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length]
  return code
}

/** A readable passphrase such as "maple-river-cedar-42". */
export function newPassphrase(): string {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  const words = Array.from(bytes.slice(0, 4), (byte) => WORDS[byte % WORDS.length])
  return `${words.join('-')}-${10 + (bytes[4] % 90)}`
}

/** Keep only the letters and digits of a typed sync code, in upper case. */
export function normalizeSyncCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/** Show a sync code in groups of four: ABCD-EFGH-JKLM-NPQR. */
export function formatSyncCode(code: string): string {
  return code.replace(/(.{4})(?=.)/g, '$1-')
}

/* -------------------------------------------------------------------------- */
/* Crypto                                                                     */
/* -------------------------------------------------------------------------- */

/** Derive the AES key for a passphrase and sync code. Both devices use the same salt. */
export async function deriveKeyBase64(passphrase: string, code: string): Promise<string> {
  const saltInput = new TextEncoder().encode(`tend-sync:${code}`)
  const saltBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', toBuffer(saltInput))).slice(0, 16)
  const baseKey = await crypto.subtle.importKey(
    'raw',
    toBuffer(new TextEncoder().encode(passphrase.normalize('NFKC'))),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toBuffer(saltBytes), iterations: ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  )
  const raw = await crypto.subtle.exportKey('raw', key)
  return bytesToBase64(new Uint8Array(raw))
}

async function importKey(keyBase64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', toBuffer(base64ToBytes(keyBase64)), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export async function encryptPayload(keyBase64: string, payload: SyncPayload): Promise<string> {
  const key = await importKey(keyBase64)
  const iv = new Uint8Array(12)
  crypto.getRandomValues(iv)
  const plain = new TextEncoder().encode(stableStringify(payload))
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toBuffer(iv) }, key, toBuffer(plain)))
  const joined = new Uint8Array(iv.length + cipher.length)
  joined.set(iv)
  joined.set(cipher, iv.length)
  return bytesToBase64(joined)
}

export async function decryptPayload(keyBase64: string, blob: string): Promise<SyncPayload> {
  const joined = base64ToBytes(blob)
  if (joined.length <= 12) throw new Error('That sync data is damaged.')
  const key = await importKey(keyBase64)
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toBuffer(joined.slice(0, 12)) },
    key,
    toBuffer(joined.slice(12)),
  )
  const parsed = JSON.parse(new TextDecoder().decode(plain)) as { state?: unknown; tombstones?: unknown }
  const tombstones: Record<string, number> = {}
  if (parsed.tombstones && typeof parsed.tombstones === 'object' && !Array.isArray(parsed.tombstones)) {
    for (const [id, time] of Object.entries(parsed.tombstones as Record<string, unknown>)) {
      if (typeof time === 'number' && Number.isFinite(time)) tombstones[id] = time
    }
  }
  return { state: normalizeState(parsed.state), tombstones }
}

/* -------------------------------------------------------------------------- */
/* Saved settings                                                             */
/* -------------------------------------------------------------------------- */

export function loadSyncConfig(): SyncConfig | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(META_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<SyncConfig>
    if (typeof data.code !== 'string' || typeof data.key !== 'string') return null
    const tombstones: Record<string, number> = {}
    if (data.tombstones && typeof data.tombstones === 'object' && !Array.isArray(data.tombstones)) {
      for (const [id, time] of Object.entries(data.tombstones as Record<string, unknown>)) {
        if (typeof time === 'number' && Number.isFinite(time)) tombstones[id] = time
      }
    }
    return {
      code: normalizeSyncCode(data.code),
      key: data.key,
      version: typeof data.version === 'number' && Number.isFinite(data.version) ? data.version : 0,
      syncedHash: typeof data.syncedHash === 'string' ? data.syncedHash : '',
      tombstones,
    }
  } catch {
    return null
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(config))
  } catch {
    // Storage may be unavailable; sync still works for this session.
  }
}

export function clearSyncConfig(): void {
  try {
    window.localStorage.removeItem(META_KEY)
  } catch {
    // Nothing saved.
  }
}

/** Make a fresh sync identity for this device. Returns the code and passphrase to share. */
export async function createSyncConfig(): Promise<{ config: SyncConfig; passphrase: string }> {
  const code = randomCode()
  const passphrase = newPassphrase()
  const key = await deriveKeyBase64(passphrase, code)
  return { config: { code, key, version: 0, syncedHash: '', tombstones: {} }, passphrase }
}

/** Build a config for a device that joins an existing sync code. */
export async function joinSyncConfig(codeInput: string, passphrase: string): Promise<SyncConfig> {
  const code = normalizeSyncCode(codeInput)
  if (code.length !== CODE_LENGTH) throw new Error('A sync code has 16 letters and numbers.')
  if (passphrase.trim().length < 6) throw new Error('The passphrase is too short. Check it on your other device.')
  const key = await deriveKeyBase64(passphrase.trim(), code)
  return { code, key, version: 0, syncedHash: '', tombstones: {} }
}

/* -------------------------------------------------------------------------- */
/* Merge                                                                      */
/* -------------------------------------------------------------------------- */

function pickHabit(local: Habit, remote: Habit): Habit {
  // The newer edit wins. Older saves have no updatedAt, so they lose to an edit.
  const localTime = Date.parse(local.updatedAt ?? local.createdOn)
  const remoteTime = Date.parse(remote.updatedAt ?? remote.createdOn)
  return remoteTime > localTime ? remote : local
}

/**
 * Join two gardens made on different devices since the last sync.
 * Habits and notes from both sides are kept. When both sides changed the same
 * habit, the newer edit wins. Deleted habits stay deleted.
 */
export function mergePayloads(local: SyncPayload, remote: SyncPayload): SyncPayload {
  const tombstones: Record<string, number> = { ...remote.tombstones }
  for (const [id, time] of Object.entries(local.tombstones)) {
    tombstones[id] = Math.max(tombstones[id] ?? 0, time)
  }
  const deleted = new Set(Object.keys(tombstones))

  const habits = new Map<string, Habit>()
  for (const habit of remote.state.habits) {
    if (!deleted.has(habit.id)) habits.set(habit.id, habit)
  }
  for (const habit of local.state.habits) {
    if (deleted.has(habit.id)) continue
    const other = habits.get(habit.id)
    habits.set(habit.id, other ? pickHabit(habit, other) : habit)
  }

  const checkins: TendState['checkins'] = {}
  for (const source of [remote.state.checkins, local.state.checkins]) {
    for (const [date, day] of Object.entries(source)) {
      checkins[date] = { ...(checkins[date] ?? {}), ...day }
    }
  }

  const state = normalizeState({
    habits: [...habits.values()],
    checkins,
    energyByDate: { ...remote.state.energyByDate, ...local.state.energyByDate },
    notesByDate: { ...remote.state.notesByDate, ...local.state.notesByDate },
  })

  return { state, tombstones }
}

/* -------------------------------------------------------------------------- */
/* Network                                                                    */
/* -------------------------------------------------------------------------- */

export type SyncApiState = 'ok' | 'unavailable' | 'offline' | 'bad-response'

export type SyncAttempt =
  | { ok: true; result: SyncResult }
  | { ok: false; reason: SyncApiState; message: string; config?: SyncConfig }

/** Where the sync API lives. GitHub Pages is static, so it uses the Worker site. */
const SYNC_BASE =
  import.meta.env.VITE_SYNC_SERVER ?? (import.meta.env.MODE === 'pages' ? 'https://tend-dykoil-preview.freebuff.site' : '')

function syncUrl(code: string): string {
  return `${SYNC_BASE}/api/sync/${code}`
}

type RemoteBlob = { version: number; blob: string }

async function apiGet(code: string): Promise<RemoteBlob | null> {
  const response = await fetch(syncUrl(code), { method: 'GET', cache: 'no-store' })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`GET ${response.status}`)
  const data = (await response.json()) as Partial<RemoteBlob>
  if (typeof data.version !== 'number' || typeof data.blob !== 'string') throw new Error('GET bad body')
  return { version: data.version, blob: data.blob }
}

async function apiPut(
  code: string,
  baseVersion: number,
  blob: string,
): Promise<{ ok: true; version: number } | { ok: false; remote: RemoteBlob }> {
  const response = await fetch(syncUrl(code), {
    method: 'PUT',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ baseVersion, blob }),
  })
  if (response.status === 409) {
    const data = (await response.json()) as Partial<RemoteBlob>
    if (typeof data.version === 'number' && typeof data.blob === 'string') {
      return { ok: false, remote: { version: data.version, blob: data.blob } }
    }
    throw new Error('PUT bad conflict body')
  }
  if (!response.ok) throw new Error(`PUT ${response.status}`)
  const data = (await response.json()) as { version?: unknown }
  if (typeof data.version !== 'number') throw new Error('PUT bad body')
  return { ok: true, version: data.version }
}

/* -------------------------------------------------------------------------- */
/* Sync                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Join an existing garden: open the encrypted blob and return its state.
 * The caller replaces the local garden with it after saving a backup file.
 */
export async function adoptRemote(config: SyncConfig): Promise<SyncAttempt> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return { ok: false, reason: 'unavailable', message: 'Sync needs a secure https connection.' }
  }
  try {
    const remote = await apiGet(config.code)
    if (remote === null) {
      return {
        ok: false,
        reason: 'bad-response',
        message: 'No garden found with that sync code yet. Start sync on the first device, then try again.',
      }
    }
    if (remote.blob.length > MAX_BLOB_CHARS) {
      return { ok: false, reason: 'bad-response', message: 'The synced garden is too large to open.' }
    }
    let payload: SyncPayload
    try {
      payload = await decryptPayload(config.key, remote.blob)
    } catch {
      return { ok: false, reason: 'bad-response', message: 'That sync code and passphrase do not open this garden.' }
    }
    const hash = await digestText(stableStringify(payload))
    return {
      ok: true,
      result: {
        config: { ...config, version: remote.version, syncedHash: hash, tombstones: payload.tombstones },
        state: payload.state,
        outcome: 'pulled',
      },
    }
  } catch {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    return {
      ok: false,
      reason: offline ? 'offline' : 'unavailable',
      message: offline
        ? 'You are offline. Connect to the network and try again.'
        : 'Could not reach the sync service. Try again in a moment.',
    }
  }
}

/**
 * Pull the other device's changes, join them with local data, and push the
 * result. Safe to call at any time. Never runs two writes on a stale version.
 */
export async function runSyncOnce(
  config: SyncConfig,
  localState: TendState,
  onProgress?: (notice: SyncOutcome) => void,
): Promise<SyncAttempt> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return { ok: false, reason: 'unavailable', message: 'Sync needs a secure https connection.' }
  }

  let current = config
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const localPayload: SyncPayload = { state: localState, tombstones: current.tombstones }
    const localHash = await digestText(stableStringify(localPayload))

    try {
      const remote = await apiGet(current.code)

      if (remote === null) {
        const blob = await encryptPayload(current.key, localPayload)
        if (blob.length > MAX_BLOB_CHARS) {
          return { ok: false, reason: 'bad-response', message: 'Your garden is too large to sync.' }
        }
        const put = await apiPut(current.code, 0, blob)
        if (put.ok) {
          onProgress?.('pushed')
          return {
            ok: true,
            result: {
              config: { ...current, version: put.version, syncedHash: localHash },
              state: null,
              outcome: 'pushed',
            },
          }
        }
        continue
      }

      if (remote.blob.length > MAX_BLOB_CHARS) {
        return { ok: false, reason: 'bad-response', message: 'The synced garden is too large to open.' }
      }

      let remotePayload: SyncPayload
      try {
        remotePayload = await decryptPayload(current.key, remote.blob)
      } catch {
        return {
          ok: false,
          reason: 'bad-response',
          message: 'That sync code and passphrase do not open this garden.',
        }
      }

      const remoteHash = await digestText(stableStringify(remotePayload))
      const localDirty = localHash !== current.syncedHash

      // The server holds exactly what this device last synced.
      if (remote.version === current.version) {
        if (!localDirty) {
          onProgress?.('same')
          return {
            ok: true,
            result: { config: { ...current, syncedHash: localHash }, state: null, outcome: 'same' },
          }
        }
        const put = await apiPut(current.code, remote.version, await encryptPayload(current.key, localPayload))
        if (put.ok) {
          onProgress?.('pushed')
          return {
            ok: true,
            result: {
              config: { ...current, version: put.version, syncedHash: localHash },
              state: null,
              outcome: 'pushed',
            },
          }
        }
        continue
      }

      // Another device pushed since this device last synced.
      if (!localDirty) {
        onProgress?.('pulled')
        return {
          ok: true,
          result: {
            config: { ...current, version: remote.version, syncedHash: remoteHash, tombstones: remotePayload.tombstones },
            state: remotePayload.state,
            outcome: 'pulled',
          },
        }
      }

      // Both devices changed: join them and push the joined garden.
      const merged = mergePayloads(localPayload, remotePayload)
      const mergedHash = await digestText(stableStringify(merged))
      const put = await apiPut(current.code, remote.version, await encryptPayload(current.key, merged))
      if (put.ok) {
        onProgress?.('merged')
        return {
          ok: true,
          result: {
            config: { ...current, version: put.version, syncedHash: mergedHash, tombstones: merged.tombstones },
            state: merged.state,
            outcome: 'merged',
          },
        }
      }
      // 409: a third write landed. Loop and join again.
    } catch (error) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      return {
        ok: false,
        reason: offline ? 'offline' : 'unavailable',
        message: offline
          ? 'You are offline. Tend will sync when you are back on the network.'
          : 'Could not reach the sync service. Try again in a moment.',
      }
    }
  }

  return { ok: false, reason: 'unavailable', message: 'Sync is busy right now. Try again in a moment.' }
}
