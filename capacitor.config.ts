import type { CapacitorConfig } from '@capacitor/cli'

// The Android app wraps the web build. `bun run build:app` makes dist/client,
// and `cap sync android` copies it into the native project.
const config: CapacitorConfig = {
  appId: 'io.github.opolis8.tend',
  appName: 'Tend',
  webDir: 'dist/client',
  backgroundColor: '#F4EFE4',
  android: {
    backgroundColor: '#F4EFE4',
  },
  plugins: {
    // The app is light only, so keep dark status bar icons on the cream background.
    SystemBars: {
      style: 'LIGHT',
    },
  },
}

export default config
