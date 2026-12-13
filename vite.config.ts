/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { icsEvento, percorsoIcs, slotIcs } from './src/domain/condividi';

/** Pubblica un file calendario statico per ogni quarto d'ora dei prossimi 18 mesi:
 *  Safari su iPhone apre un .ics servito da un indirizzo vero direttamente nel Calendario. */
const GIORNI_ICS = 548;
function icsStatici(): Plugin {
  return {
    name: 'ics-statici',
    apply: 'build',
    generateBundle() {
      const oggi = new Date();
      const da = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - 1);
      const ora = Date.now();
      for (const t of slotIcs(da, GIORNI_ICS)) {
        this.emitFile({ type: 'asset', fileName: percorsoIcs(t), source: icsEvento(t, ora) });
      }
    },
  };
}

export default defineConfig({
  base: '/progetto-barberia-gestionale/',
  // il dev server cerca le dipendenze solo dalle due pagine dell'app (non da dist/ o .superpowers/)
  optimizeDeps: { entries: ['index.html', 'evento.html'] },
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
  build: {
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), evento: resolve(__dirname, 'evento.html') },
    },
  },
  plugins: [
    react(),
    icsStatici(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        // la pagina per i clienti e i file calendario non devono essere sostituiti dall'app
        navigateFallbackDenylist: [/evento\.html/, /\/t\/\d+\.ics$/],
      },
      manifest: {
        name: 'Barber Manager',
        short_name: 'Barber',
        lang: 'it',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#090b0d',
        theme_color: '#090b0d',
        start_url: '/progetto-barberia-gestionale/',
        scope: '/progetto-barberia-gestionale/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    globals: true,
    testTimeout: 15_000,
  },
});
