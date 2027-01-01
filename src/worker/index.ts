import { Hono } from 'hono'

// The Worker in front of the static app. Tend keeps the garden in the browser
// (localStorage). It only serves one small API for optional sync: an encrypted
// blob per sync code. The Worker cannot read the blob, and the passphrase that
// opens it never leaves the user's devices.
type Env = {
  ASSETS: Fetcher
  /** D1 database for sync blobs. Missing on a plain static host. */
  DB?: D1Database
}

const app = new Hono<{ Bindings: Env }>()

const CODE_PATTERN = /^[A-Z0-9]{16}$/
const MAX_BLOB_CHARS = 700_000

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}

function json(body: unknown, status: number, extra?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS_HEADERS, ...extra },
  })
}

async function ensureTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS sync_blobs (code TEXT PRIMARY KEY, blob TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL)',
    )
    .run()
}

app.get('/api/health', (c) => c.json({ ok: true, app: 'tend' }))
app.all('/api/health', (c) => c.json({ error: 'Method not allowed' }, 405, { Allow: 'GET, HEAD' }))

// Optional sync: one encrypted blob per sync code, with a version number so
// two devices cannot silently overwrite each other.
app.options('/api/sync/:code', () => new Response(null, { status: 204, headers: CORS_HEADERS }))

app.get('/api/sync/:code', async (c) => {
  const code = c.req.param('code')
  if (!CODE_PATTERN.test(code)) return json({ error: 'Bad sync code' }, 400)
  const db = c.env.DB
  if (!db) return json({ error: 'Sync is not set up here.' }, 503)
  await ensureTable(db)
  const row = await db.prepare('SELECT blob, version FROM sync_blobs WHERE code = ?').bind(code).first<{ blob: string; version: number }>()
  if (!row) return json({ error: 'Not found' }, 404)
  return json({ version: row.version, blob: row.blob }, 200)
})

app.put('/api/sync/:code', async (c) => {
  const code = c.req.param('code')
  if (!CODE_PATTERN.test(code)) return json({ error: 'Bad sync code' }, 400)
  const db = c.env.DB
  if (!db) return json({ error: 'Sync is not set up here.' }, 503)

  let body: { baseVersion?: unknown; blob?: unknown }
  try {
    body = (await c.req.json()) as { baseVersion?: unknown; blob?: unknown }
  } catch {
    return json({ error: 'Bad JSON' }, 400)
  }
  const baseVersion = body.baseVersion
  const blob = body.blob
  if (typeof baseVersion !== 'number' || !Number.isInteger(baseVersion) || baseVersion < 0) {
    return json({ error: 'Bad version' }, 400)
  }
  if (typeof blob !== 'string' || blob.length === 0 || blob.length > MAX_BLOB_CHARS) {
    return json({ error: 'Bad sync data' }, 400)
  }

  await ensureTable(db)
  const now = new Date().toISOString()
  const result = await db
    .prepare(
      `INSERT INTO sync_blobs (code, blob, version, updated_at) VALUES (?, ?, 1, ?)
       ON CONFLICT(code) DO UPDATE SET blob = excluded.blob, version = sync_blobs.version + 1, updated_at = excluded.updated_at
       WHERE sync_blobs.version = ?`,
    )
    .bind(code, blob, now, baseVersion)
    .run()

  if ((result.meta.changes ?? 0) > 0) {
    return json({ ok: true, version: baseVersion + 1 }, 200)
  }

  // Someone else wrote first. Send back the current blob so the client can join it.
  const row = await db.prepare('SELECT blob, version FROM sync_blobs WHERE code = ?').bind(code).first<{ blob: string; version: number }>()
  if (!row) return json({ error: 'Conflict' }, 409)
  return json({ version: row.version, blob: row.blob }, 409)
})

// Unknown API paths are a JSON 404, never the SPA's index.html.
app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
