import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/status': 'http://localhost:5000',
      '/slides': 'http://localhost:5000',
      '/event': 'http://localhost:5000',
      '/timer': 'http://localhost:5000',
      '/network': 'http://localhost:5000',
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true
      }
    }
  }
});
