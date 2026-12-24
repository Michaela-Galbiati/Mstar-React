import { defineConfig } from 'vite';
export default defineConfig({
  root: 'demo',
  publicDir: false,
  build: { outDir: '../dist', emptyOutDir: true, sourcemap: false },
});
