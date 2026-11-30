import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // 'spa' (the default) serves index.html for any path without a file
  // extension, so /callback reaches the app in `vite dev` and `vite preview`.
  appType: 'spa',
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true }
})
