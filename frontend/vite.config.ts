import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget =
    process.env.ROOM_BOOKING_API_PROXY_TARGET ||
    env.ROOM_BOOKING_API_PROXY_TARGET ||
    'http://localhost:3000'
  const scanHostname = (
    process.env.VITE_CHECKOUT_SCAN_HOSTNAME ||
    env.VITE_CHECKOUT_SCAN_HOSTNAME
  )
    ?.trim()
    .toLowerCase()

  return {
    plugins: [react()],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      restoreMocks: true,
      clearMocks: true,
    },
    server: {
      allowedHosts: scanHostname ? [`${scanHostname}.local`] : undefined,
      proxy: {
        '/api/v1': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
