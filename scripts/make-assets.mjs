// Makes the Android icon, splash and Play Store icon from the web app icon.
// Run from the project root: bun scripts/make-assets.mjs
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

const iconSvg = readFileSync('public/icon.svg')
mkdirSync('assets', { recursive: true })
mkdirSync('store', { recursive: true })

// Full app icon for legacy launchers and the store listing.
await sharp(iconSvg).resize(1024, 1024).png().toFile('assets/icon-only.png')
await sharp(iconSvg).resize(512, 512).png().toFile('store/icon-512.png')

// Adaptive icon: solid green background, art kept inside the safe circle.
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#2F5D46' } })
  .png()
  .toFile('assets/icon-background.png')
const foreground = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <circle cx="256" cy="256" r="172" fill="#F4EFE4"/>
  <ellipse cx="256" cy="346" rx="88" ry="18" fill="#E1D5C1"/>
  <path d="M256 340 C 244 298 264 250 256 196" fill="none" stroke="#2F5D46" stroke-width="15" stroke-linecap="round"/>
  <ellipse cx="206" cy="278" rx="56" ry="23" fill="#6E9B7A" transform="rotate(-28 206 278)"/>
  <ellipse cx="306" cy="250" rx="56" ry="23" fill="#4F7D63" transform="rotate(28 306 250)"/>
  <circle cx="256" cy="176" r="34" fill="#D96C47"/>
  <circle cx="256" cy="176" r="15" fill="#E8B04A"/>
</svg>`)
const small = await sharp(foreground).resize(960, 960).png().toBuffer()
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: small, gravity: 'centre' }])
  .png()
  .toFile('assets/icon-foreground.png')

// Splash image: cream square with the rounded mark in the centre.
const logo = await sharp(iconSvg).resize(640, 640).png().toBuffer()
await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#F4EFE4' } })
  .composite([{ input: logo, gravity: 'centre' }])
  .png()
  .toFile('assets/splash.png')

console.log('Wrote assets/ and store/icon-512.png')
