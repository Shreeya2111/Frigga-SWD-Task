import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // strictPort: fail if 5173 is taken instead of silently moving to another port
  server: { port: 5173, strictPort: true },
});
