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
      registerType: 'prompt',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'],
      manifest: {
        name: 'Alma Online',
        short_name: 'Alma Online',
        description: 'JAMB and Post-UTME prep, university courses, past questions and timed mock exams.',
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
        // Headroom for the biggest single file; the per-course data files are handled separately below.
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        // The app itself is saved on first visit. The per-course data files (about 8 MB for all courses)
        // are NOT downloaded up front: each is saved the first time a student opens that course, so
        // nobody pays data for courses they never study, and an opened course still works offline.
        globIgnores: ['**/*_questions-*.js', '**/*_lessons-*.js', '**/*_notes-*.js', '**/_worker.js'],
        // Cache course notes/questions data so students can keep reading
        // material they've already opened even when their data runs out.
        runtimeCaching: [
          // Avatar pictures: saved the first time they are seen, so students do not download them again.
          { urlPattern: /\/avatars\/[\w-]+\.webp$/i, handler: 'CacheFirst', options: { cacheName: 'avatars', expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 90 } } },
          {
            urlPattern: /\/assets\/[a-z0-9~_-]+_(questions|lessons|notes)-[\w-]+\.js$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'course-data',
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 120 },
              cacheableResponse: { statuses: [200] }
            }
          },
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
