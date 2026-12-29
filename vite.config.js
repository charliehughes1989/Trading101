import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: works on /AIBOT/, /Trading/, or any repo name.
export default defineConfig({
  plugins: [react()],
  base: './',
});
