/** Tiny sound and haptic helpers. Off by default. */

const SOUND_KEY = 'tend:sound'

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) === '1'
  } catch {
    return false
  }
}

export function setSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? '1' : '0')
  } catch {
    // Ignore storage failures.
  }
}

/** Play a short two-note chime. No-op when sound is off or unsupported. */
export function playChime(): void {
  if (!isSoundOn()) return
  try {
    const AudioContextCtor: (new () => AudioContext) | undefined =
      (window as unknown as { AudioContext?: new () => AudioContext }).AudioContext ||
      (window as unknown as { webkitAudioContext?: new () => AudioContext }).webkitAudioContext
    if (!AudioContextCtor) return
    const ctx = new AudioContextCtor()
    const now = ctx.currentTime
    const notes = [523.25, 659.25]
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + index * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.12 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + index * 0.12)
      osc.stop(now + index * 0.12 + 0.24)
    })
    window.setTimeout(() => void ctx.close(), 600)
  } catch {
    // Ignore audio failures silently.
  }
}

/** Short vibration on supported devices. No-op otherwise. */
export function hapticTap(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(12)
    }
  } catch {
    // Ignore.
  }
}
