import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Relative base so the built site works from any GitHub Pages path.
// Output goes to docs/ so Pages can serve it straight from the main branch.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: { outDir: 'docs', emptyOutDir: true },
});
