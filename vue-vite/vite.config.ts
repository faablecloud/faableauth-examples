import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Fixed port so it matches the callback/logout/origin URLs registered for the client.
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true }
})
