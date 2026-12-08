import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative by default (works from any static folder / booth laptop). CI sets VITE_BASE=/angle-lock/ for GitHub Pages.
  base: process.env.VITE_BASE ?? './',
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
