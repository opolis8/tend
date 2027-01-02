// Install and first-run helpers. Tend can be added to a phone's home screen so
// it opens like an app. iPhone needs iOS 16.4 or later for reminders.
import { Capacitor } from '@capacitor/core'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: InstallPromptEvent | null = null

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as InstallPromptEvent
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
  })
}

export type InstallPlatform = 'ios' | 'android' | 'desktop'

export function installPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop'
  const agent = navigator.userAgent
  if (/iPad|iPhone|iPod/.test(agent)) return 'ios'
  // iPad on iOS 13+ reports a Mac user agent but has a touch screen.
  if (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1) return 'ios'
  if (/Android/i.test(agent)) return 'android'
  return 'desktop'
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  // The Android app is always "installed", so hide browser install steps.
  if (Capacitor.isNativePlatform()) return true
  const iosStandalone = (navigator as unknown as { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true
}

/** True when the browser has offered its own install prompt. */
export function canInstall(): boolean {
  return deferredPrompt !== null
}

/** Open the browser install prompt. Returns true when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false
  const event = deferredPrompt
  deferredPrompt = null
  await event.prompt()
  const choice = await event.userChoice
  return choice.outcome === 'accepted'
}

/** Short install steps for the current device. */
export function installTip(): string {
  if (isStandalone()) return 'Tend is installed on this device. Open it from your home screen or app list.'
  if (installPlatform() === 'ios') {
    return 'On iPhone or iPad: tap Share, then Add to Home Screen. Tend sends reminders on iPhone only with iOS 16.4 or later.'
  }
  if (installPlatform() === 'android') {
    return 'On Android: tap the browser menu (three dots), then Add to Home screen or Install app.'
  }
  return 'On a computer: use the install icon in the address bar, or the browser menu, to install Tend as an app.'
}

const WELCOME_KEY = 'tend:welcomed:v1'

/** True until the first-run welcome has been closed once. */
export function hasWelcomed(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === 'yes'
  } catch {
    // Without storage the welcome would repeat. Show it once per session.
    return false
  }
}

export function markWelcomed(): void {
  try {
    window.localStorage.setItem(WELCOME_KEY, 'yes')
  } catch {
    // Nothing to save; the welcome simply shows again next time.
  }
}
