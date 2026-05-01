import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/

let proxyBackendWarned = false

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://localhost:5000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5174,
      // If 5174 is taken (e.g. another Vite tab), try the next port instead of failing.
      // OAuth: keep server/.env CLIENT_URL and GOOGLE_AUTH_REDIRECT_URI in sync with the URL Vite prints.
      strictPort: false,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          configure(proxy) {
            proxy.on('error', (err) => {
              if (err?.code === 'ECONNREFUSED') {
                if (!proxyBackendWarned) {
                  proxyBackendWarned = true
                  console.warn(
                    `\n[vite] Cannot reach API at ${backendTarget} (ECONNREFUSED).\n` +
                      '  Start the server:  cd server && npm run dev\n' +
                      '  Or from repo root:  npm run dev\n',
                  )
                }
                return
              }
              console.error('[vite] /api proxy error:', err)
            })
          },
        },
      },
    },
  }
})
