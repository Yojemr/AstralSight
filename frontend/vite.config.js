import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const proxy = { '/api': 'http://127.0.0.1:4200' }

export default defineConfig({
  server: { host: '127.0.0.1', port: 4199, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 4201, strictPort: true, proxy },
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js$/ }] } },
    },
  },
  cacheDir: 'node_modules/.cache/astralsight-vite',
  optimizeDeps: {
    include: [
      '@mui/icons-material/ArrowBackRounded',
      '@mui/icons-material/FileUploadOutlined',
      '@mui/icons-material/PhotoOutlined',
    ],
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        id: './',
        name: 'AstralSight',
        short_name: 'AstralSight',
        description: 'Explorador celeste y galería de observaciones',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#060606',
        background_color: '#060606',
        icons: [
          { src: 'pwa/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['**/*.{html,js,png,jpg,webp}'],
        globIgnores: ['atlas/surfaces/**', 'atlas/survey/**'],
        runtimeCaching: [{
          urlPattern: /\/atlas\/surfaces\/hd\/[a-z]+\.jpg$/,
          handler: 'CacheFirst',
          options: { cacheName: 'astralsight-hd-v1', expiration: { maxEntries: 3, maxAgeSeconds: 2592000 } },
        }, {
          urlPattern: /\/atlas\/surfaces\/[a-z]+\.(?:jpg|png)$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'astralsight-surfaces', expiration: { maxEntries: 18 } },
        }, {
          urlPattern: /\/atlas\/survey\/[a-z0-9-]+\.jpg$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'astralsight-survey', expiration: { maxEntries: 48 } },
        }],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
