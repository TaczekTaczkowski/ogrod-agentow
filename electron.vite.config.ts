import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

// Zasady bezpieczeństwa strony. blob: to obrazki z paczki grafik, już sprawdzone przez proces główny. Tylko w zbudowanej wersji, bo tryb "dev" potrzebuje skryptów w treści.
const csp = {
  name: 'csp',
  apply: 'build' as const,
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'"
      },
      injectTo: 'head-prepend' as const
    }
  ]
}

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [react(), csp],
    build: { assetsInlineLimit: 0 }
  }
})
