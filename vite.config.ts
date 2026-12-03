import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { cloudflare } from '@cloudflare/vite-plugin'

const base = process.env.VITE_BASE || '/'
const isGhPages = process.env.DEPLOY_TARGET === 'gh-pages'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'data/questions.json'],
      manifest: {
        name: '接梗练习室 · 高情商聊天话术训练',
        short_name: '接梗练习室',
        description: '每天10分钟、10道真实聊天选择题，用即时评分和拆解练出高情商与幽默感',
        theme_color: '#F6F3EC',
        background_color: '#F6F3EC',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: base,
        scope: base,
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json}'],
        runtimeCaching: [
          {
            urlPattern: /\/data\/questions\.json$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'questions-data-cache',
            },
          },
        ],
      },
    }),
    ...(!isGhPages ? [cloudflare()] : []),
  ],
})