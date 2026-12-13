import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// In-copyright pictures live in local/img (git-ignored). Only the dev server
// serves them, so they can never end up in docs/ or on the public site.
const localImages = {
  name: 'local-images',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/img-local', (req, res) => {
      const file = path.join(process.cwd(), 'local/img', path.basename(req.url.split('?')[0]));
      if (!fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', 'image/webp');
      fs.createReadStream(file).pipe(res);
    });
  },
};

// Relative base so the built site works from any GitHub Pages path.
// Output goes to docs/ so Pages can serve it straight from the main branch.
export default defineConfig({
  base: './',
  plugins: [svelte(), localImages],
  build: { outDir: 'docs', emptyOutDir: true },
});
