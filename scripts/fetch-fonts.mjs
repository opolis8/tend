// Downloads the two web fonts into src/assets/fonts before a build, so the
// fonts are stored inside the site and the Android app (no network needed).
// The files are not kept in git; this script skips any file that exists.
// Fonts: DM Sans and Fraunces (SIL Open Font License), served by Google Fonts.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const FONTS = [
  ['dm-sans-latin.woff2', 'https://fonts.gstatic.com/s/dmsans/v17/rP2Hp2ywxg089UriCZOIHQ.woff2'],
  [
    'fraunces-normal-latin.woff2',
    'https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeA.woff2',
  ],
  [
    'fraunces-italic-latin.woff2',
    'https://fonts.gstatic.com/s/fraunces/v40/6NU58FyLNQOQZAnv9ZwNjucMHVn85Ni7emAe9lKqZTnbB-gzTK0K1ChjeveQ.woff2',
  ],
]

const dir = new URL('../src/assets/fonts/', import.meta.url)
mkdirSync(dir, { recursive: true })

for (const [name, url] of FONTS) {
  const target = new URL(name, dir)
  if (existsSync(target)) continue
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not download ${name}: HTTP ${response.status}`)
  writeFileSync(target, new Uint8Array(await response.arrayBuffer()))
  console.log(`Downloaded ${name}`)
}
