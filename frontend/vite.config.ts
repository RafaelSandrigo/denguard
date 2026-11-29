import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Em desenvolvimento o Vite roda no container "vite" e é acessado pelo nginx local
// (http://localhost:${LOCAL_HTTP_PORT}), que também encaminha /api ao Laravel.
// O HMR passa pelo mesmo nginx, por isso o clientPort é a porta publicada dele.
const hmrClientPort = Number(process.env.VITE_HMR_CLIENT_PORT ?? 8080)

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    hmr: { clientPort: hmrClientPort },
    // Bind mount em Docker: inotify nem sempre chega ao container (ex.: discos NTFS).
    watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === 'true' },
  },
})
