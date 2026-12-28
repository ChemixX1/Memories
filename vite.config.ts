import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { coverAssets } from './server/covers.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), coverAssets()],
});
