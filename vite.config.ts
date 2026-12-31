import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The normal build serves the app from the site root. The GitHub Pages build
// (`--mode pages`) serves it from /tend/, the path of the repository.
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/tend/' : '/',
  plugins: [react(), cloudflare()],
  server: { port: 3000, strictPort: false },
}))
