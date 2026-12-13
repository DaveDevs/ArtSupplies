// Fetches pictures of in-copyright works that Wikimedia Commons cannot host.
// PERSONAL USE ONLY: they are saved to local/img, which git ignores and the
// build never copies, so they are never published. Sizes are recorded in
// data/copyright-images.json so the catalogue build knows about them.
//
//   npm run data:copyright      then      npm run data

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(root, 'local/img');
const UA = 'ArtCatalogueBuilder/0.1 (static educational site build script)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, json) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': (url.includes('wiki') || url.includes('artic.edu')) ? UA : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', Accept: 'image/avif,image/webp,image/*,*/*', 'AIC-User-Agent': UA } });
    if (res.status === 429 || res.status >= 500) { await sleep(6000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status}`);
    return json ? res.json() : Buffer.from(await res.arrayBuffer());
  }
  throw new Error('rate limited');
}

/** "en:Name.jpg" or "commons:Name.jpg" -> download URL */
async function fileUrl(spec) {
  const [site, ...rest] = spec.split(':');
  const host = site === 'en' ? 'en.wikipedia.org' : 'commons.wikimedia.org';
  const j = await get(`https://${host}/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=1280&titles=${encodeURIComponent('File:' + rest.join(':'))}`, true);
  const ii = Object.values(j.query.pages)[0].imageinfo?.[0];
  return ii?.thumburl ?? ii?.url;
}

const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
const works = [];
for (const f of await fs.readdir(path.join(root, 'data/works'))) works.push(...JSON.parse(await fs.readFile(path.join(root, 'data/works', f), 'utf8')));
const cache = JSON.parse(await fs.readFile(path.join(root, 'data/image-cache.json'), 'utf8'));
await fs.mkdir(DIR, { recursive: true });
const indexFile = path.join(root, 'data/copyright-images.json');
const index = JSON.parse(await fs.readFile(indexFile, 'utf8').catch(() => '{}'));

for (const w of works) {
  if (cache[w.id]?.hosted || index[w.id]) continue;
  try {
    let url;
    if (w.source?.startsWith('http')) url = w.source; // a direct image address
    else if (w.source) url = await fileUrl(w.source);
    else if (w.wiki && norm(w.wiki) !== norm(w.artist)) {
      // Only when the article is about the work itself; an artist's page leads with their portrait.
      const j = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(w.wiki)}`, true);
      url = j.originalimage?.source;
    }
    if (!url) { console.log(`·  no picture found  ${w.id}`); continue; }
    const buf = await get(url);
    const meta = await sharp(buf).rotate().resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(DIR, `${w.id}.webp`));
    await sharp(buf).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toFile(path.join(DIR, `${w.id}-t.webp`));
    index[w.id] = { w: meta.width, h: meta.height };
    console.log(`✔  ${w.id}  ${meta.width}×${meta.height}`);
  } catch (e) {
    console.log(`·  failed (${e.message})  ${w.id}`);
  }
  await fs.writeFile(indexFile, JSON.stringify(index, null, 1));
  await sleep(1500);
}
console.log(`\n${Object.keys(index).length} in-copyright pictures in local/img (this computer only)`);
