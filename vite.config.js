import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Personal-use pictures of in-copyright works live in local/img (git-ignored).
// They are served only by the dev server, so they can never end up in docs/.
const localImages = {
  name: 'local-images',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/img-local', (req, res) => {
      const file = path.join(process.cwd(), 'local/img', path.basename(req.url.split('?')[0]));
      if (!fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', file.endsWith('.json') ? 'application/json' : 'image/webp');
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
