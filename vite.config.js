import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { writeCatalog, DATA_DIR } from './scripts/build-indexes.mjs'

// Rebuilds src/data/generated/catalog.json (the small course index) at the start of every build and
// dev session, and again whenever a course data file changes while `vite dev` is running. So it works
// whether Vercel runs `npm run build` or plain `vite build`, and nothing has to be run by hand.
function courseCatalog() {
  const isCourseFile = (f) => /[\\/]data[\\/][a-z0-9]+_(notes|questions|lessons)\.json$/i.test(f)
  return {
    name: 'firstclass-course-catalog',
    buildStart() {
      writeCatalog()
    },
    configureServer(server) {
      server.watcher.add(DATA_DIR)
      const refresh = (f) => {
        if (!isCourseFile(f)) return
        try {
          writeCatalog() // only writes when something changed; vite then reloads the page by itself
        } catch (e) {
          server.config.logger.error(String(e.message || e))
        }
      }
      server.watcher.on('change', refresh).on('add', refresh).on('unlink', refresh)
    }
  }
}

export default defineConfig({
  plugins: [
    courseCatalog(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'],
      manifest: {
        name: 'FirstClass',
        short_name: 'FirstClass',
        description: 'Step-by-step lessons, past-question practice, timed tests and a CGPA tracker.',
        theme_color: '#14171C',
        background_color: '#FAFAF8',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Course lessons, questions and notes are separate lazy files (one per course). They are all
        // precached (js is in the default globPatterns) so a course opened once works offline.
        // The largest is well under the 2 MiB default; the higher limit is headroom for bigger courses.
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        // Cache course notes/questions data so students can keep reading
        // material they've already opened even when their data runs out.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'firestore-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 14 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ]
})
