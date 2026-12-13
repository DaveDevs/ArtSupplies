// Builds the catalogue the site reads.
//
//   data/works/*.json  (hand-curated)  ->  src/generated/catalogue.json + public/img/*
//
// For each work it looks up the image on Wikimedia, decides whether we are
// allowed to host it, downloads and resizes it, and pulls out a colour palette.
// Works we can't host stay in the catalogue as "cards" that link out.
//
// Results are cached in data/image-cache.json, so re-runs only fetch new works.
// Use `npm run data -- --refresh id1,id2` to force a re-fetch.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKS_DIR = path.join(root, 'data/works');
const CACHE = path.join(root, 'data/image-cache.json');
const IMG_DIR = path.join(root, 'public/img');
const OUT = path.join(root, 'src/generated/catalogue.json');

const UA = 'ArtCatalogueBuilder/0.1 (static educational site build script)';
// Copyright in the UK lasts 70 years after the maker's death.
const PD_DEATH_YEAR = new Date().getFullYear() - 71;
const FULL_WIDTH = 1280; // a standard Wikimedia thumbnail step
const THUMB_WIDTH = 480;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stripHtml = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function getJson(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) { await sleep(6000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    return res.json();
  }
  throw new Error(`gave up on ${url}`);
}

async function getBuffer(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status === 429 || res.status >= 500) { await sleep(6000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    return Buffer.from(await res.arrayBuffer());
  }
  throw new Error(`gave up on ${url}`);
}

/** Lead image of an English Wikipedia article, if it lives on Commons. */
async function commonsFileFromWiki(title) {
  const j = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
  const src = j.originalimage?.source;
  const page = j.content_urls?.desktop?.page;
  if (!src) return { page, reason: 'article has no lead image' };
  if (!src.includes('/wikipedia/commons/')) return { page, reason: 'image is non-free (not on Commons)' };
  // Original:  .../commons/a/ab/Name.jpg      Thumbnail: .../commons/thumb/a/ab/Name.jpg/3840px-Name.jpg
  const parts = new URL(src).pathname.split('/');
  const name = parts.includes('thumb') ? parts.at(-2) : parts.at(-1);
  return { page, file: decodeURIComponent(name) };
}

async function commonsInfo(file) {
  const name = file.replace(/^File:/, '');
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo' +
    `&iiprop=url|extmetadata|size&iiurlwidth=${FULL_WIDTH}&titles=${encodeURIComponent('File:' + name)}`;
  const j = await getJson(url);
  const pg = Object.values(j.query.pages)[0];
  const ii = pg.imageinfo?.[0];
  if (!ii) return null;
  const m = ii.extmetadata ?? {};
  return {
    file: name,
    download: ii.thumburl ?? ii.url,
    sourceUrl: ii.descriptionurl,
    license: stripHtml(m.LicenseShortName?.value),
    credit: stripHtml(m.Artist?.value).slice(0, 140),
  };
}

const licenceAllowsHosting = (l = '') => /^(public domain|pd|cc0|cc[- ]by|no restrictions|attribution)/i.test(l) && !/nc|nd/i.test(l);

function mayHost(work, info) {
  if (work.host === false) return 'marked as link-only';
  if (!licenceAllowsHosting(info.license)) return `licence "${info.license}" not open`;
  if (work.host === true) return null; // rights checked by hand
  if (work.publicSpace) return null; // UK freedom of panorama: permanent public sculpture & buildings
  if (work.died == null && work.year < 1880) return null; // old anonymous work
  if (work.died != null && work.died <= PD_DEATH_YEAR) return null;
  return 'maker still in UK copyright';
}

// --- colour ---------------------------------------------------------------

function kmeans(pixels, k = 6, rounds = 12) {
  let centres = Array.from({ length: k }, (_, i) => pixels[Math.floor(((i + 0.5) / k) * pixels.length)].slice());
  let counts = new Array(k).fill(0);
  for (let r = 0; r < rounds; r++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0]);
    counts = new Array(k).fill(0);
    for (const p of pixels) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) {
        const d = (p[0] - centres[c][0]) ** 2 + (p[1] - centres[c][1]) ** 2 + (p[2] - centres[c][2]) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      counts[best]++; sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2];
    }
    centres = centres.map((c, i) => (counts[i] ? sums[i].map((s) => s / counts[i]) : c));
  }
  return centres
    .map((c, i) => ({ rgb: c.map(Math.round), weight: counts[i] / pixels.length }))
    .filter((c) => c.weight > 0.02)
    .sort((a, b) => b.weight - a.weight);
}

const toHex = ([r, g, b]) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function colourFamily(rgb) {
  const [h, s, l] = hsl(rgb);
  if (l < 0.13) return 'Black';
  if (l > 0.85 && s < 0.3) return 'White';
  if (s < 0.13) return 'Grey';
  if (h < 15 || h >= 345) return l < 0.3 && s < 0.5 ? 'Brown' : 'Red';
  if (h < 45) return l < 0.45 || s < 0.4 ? 'Brown' : 'Orange';
  if (h < 70) return l < 0.35 ? 'Brown' : s < 0.3 ? 'Brown' : 'Yellow';
  if (h < 165) return 'Green';
  if (h < 255) return 'Blue';
  if (h < 290) return 'Purple';
  return l < 0.35 ? 'Purple' : 'Pink';
}

/** Up to three colour families that really dominate the palette. */
function coloursFromPalette(palette) {
  const totals = {};
  for (const { hex, weight } of palette) {
    const f = colourFamily(fromHex(hex));
    totals[f] = (totals[f] ?? 0) + weight;
  }
  const neutral = new Set(['Black', 'White', 'Grey']);
  return Object.entries(totals)
    .filter(([f, w]) => (neutral.has(f) ? w >= 0.4 : w >= 0.12))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([f]) => f);
}

async function paletteOf(buffer) {
  const { data } = await sharp(buffer).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = [];
  for (let i = 0; i < data.length; i += 3) px.push([data[i], data[i + 1], data[i + 2]]);
  return kmeans(px).map((c) => ({ hex: toHex(c.rgb), weight: +c.weight.toFixed(3) }));
}

// --- main -----------------------------------------------------------------

function era(year) {
  if (year < 1400) return 'Before 1400';
  if (year < 1800) return '1400–1799';
  if (year < 1900) return '1800s';
  if (year < 1945) return '1900–1944';
  if (year < 2000) return '1945–1999';
  return '2000 onwards';
}

async function resolveImage(work) {
  let file = work.commons, page = work.wiki ? `https://en.wikipedia.org/wiki/${work.wiki}` : null;
  if (!file && work.wiki) {
    const r = await commonsFileFromWiki(work.wiki);
    page = r.page ?? page;
    if (!r.file) return { hosted: false, reason: r.reason, page };
    file = r.file;
  }
  if (!file) return { hosted: false, reason: 'no image source given', page };
  const info = await commonsInfo(file);
  if (!info) return { hosted: false, reason: `Commons file not found: ${file}`, page };
  const blocked = mayHost(work, info);
  if (blocked) return { hosted: false, reason: blocked, page };

  const original = await getBuffer(info.download);
  const full = sharp(original).rotate().resize({ width: FULL_WIDTH, height: FULL_WIDTH, fit: 'inside', withoutEnlargement: true });
  const meta = await full.clone().webp({ quality: 80 }).toFile(path.join(IMG_DIR, `${work.id}.webp`));
  await sharp(original).rotate().resize({ width: THUMB_WIDTH, height: THUMB_WIDTH, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 72 }).toFile(path.join(IMG_DIR, `${work.id}-t.webp`));
  return {
    hosted: true, page, file: info.file, w: meta.width, h: meta.height,
    license: info.license, credit: info.credit, sourceUrl: info.sourceUrl,
    palette: await paletteOf(original),
  };
}

const refreshArg = process.argv.find((a) => a.startsWith('--refresh'));
const refresh = new Set(refreshArg ? (process.argv[process.argv.indexOf(refreshArg) + 1] ?? '').split(',') : []);

const works = [];
for (const f of (await fs.readdir(WORKS_DIR)).filter((n) => n.endsWith('.json')).sort()) {
  works.push(...JSON.parse(await fs.readFile(path.join(WORKS_DIR, f), 'utf8')));
}
const cache = JSON.parse(await fs.readFile(CACHE, 'utf8').catch(() => '{}'));
await fs.mkdir(IMG_DIR, { recursive: true });
await fs.mkdir(path.dirname(OUT), { recursive: true });

// --- study notes ------------------------------------------------------------
// data/study/*.md, one block per work:
//   ## work-id
//   dig: a research question            (repeatable)
//   make1: ... make4:  making tasks, from quickest (1) to biggest (4)
//   Colour: National 5 statement || Higher statement     (any SQA prompt as the label)
//   Influences: social, cultural and other influences
const STUDY_DIR = path.join(root, 'data/study');
const study = {};
for (const f of (await fs.readdir(STUDY_DIR).catch(() => [])).filter((n) => n.endsWith('.md')).sort()) {
  let cur = null;
  for (const raw of (await fs.readFile(path.join(STUDY_DIR, f), 'utf8')).split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) { cur = study[line.slice(3).trim()] = { dig: [], tasks: {}, prompts: [], influences: '' }; continue; }
    const m = line.match(/^([^:]{1,40}):\s*(.+)$/);
    if (!cur || !m) continue;
    const [, label, text] = m;
    const key = label.toLowerCase();
    if (key === 'dig') cur.dig.push(text);
    else if (/^make[1-4]$/.test(key)) cur.tasks[key.slice(4)] = text;
    else if (key === 'influences') cur.influences = text;
    else { const [n5, higher] = text.split('||').map((t) => t.trim()); cur.prompts.push({ label, n5, higher: higher ?? n5 }); }
  }
}

// --- model answers ----------------------------------------------------------
// data/models/*.md, same layout as the study notes. Each line answers the prompt
// with the same label. Every answer is ONE point worth one mark, in three parts:
//   Colour: what | where | why || what | where | why        (National 5 || Higher)
//   what  = the point being made
//   where = the specific part of the work that shows it
//   why   = the effect: on impact or understanding, or (design) on function,
//           effectiveness or target market
const MODEL_DIR = path.join(root, 'data/models');
const parts = (text, where) => {
  const [what, at, why] = (text ?? '').split(' | ').map((t) => t.trim());
  if (!what || !at || !why) console.log(`${where}: needs "what | where | why"`);
  return { what, where: at, why };
};
for (const f of (await fs.readdir(MODEL_DIR).catch(() => [])).filter((n) => n.endsWith('.md')).sort()) {
  let cur = null, id = null;
  for (const raw of (await fs.readFile(path.join(MODEL_DIR, f), 'utf8')).split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) { id = line.slice(3).trim(); cur = study[id]; if (!cur) console.log(`Model answers for unknown work: ${id}`); continue; }
    const m = line.match(/^([^:]{1,40}):\s*(.+)$/);
    if (!cur || !m) continue;
    const [n5, higher] = m[2].split('||');
    const model = { n5: parts(n5, `${id} / ${m[1]} (N5)`), higher: parts(higher, `${id} / ${m[1]} (Higher)`) };
    if (m[1].toLowerCase() === 'influences') { cur.influencesModel = model; continue; }
    const prompt = cur.prompts.find((p) => p.label === m[1]);
    if (prompt) prompt.model = model;
    else console.log(`${id}: no prompt called "${m[1]}"`);
  }
}

// Pictures of in-copyright works, fetched by scripts/fetch-copyright-images.mjs
const copyrightImages = JSON.parse(await fs.readFile(path.join(root, 'data/copyright-images.json'), 'utf8').catch(() => '{}'));

const ids = new Set();
const out = [];
for (const work of works) {
  if (ids.has(work.id)) throw new Error(`duplicate id ${work.id}`);
  ids.add(work.id);

  const key = JSON.stringify([work.wiki, work.commons, work.host, work.publicSpace, work.died]);
  let img = cache[work.id];
  if (!img || img.key !== key || refresh.has(work.id) || refresh.has('all')) {
    try {
      img = { key, ...(await resolveImage(work)) };
    } catch (e) {
      img = { hosted: false, reason: `error: ${e.message}`, transient: true };
    }
    console.log(`${img.hosted ? '✔ hosted' : '· card  '}  ${work.id}${img.hosted ? `  [${img.license}]` : `  (${img.reason})`}`);
    if (!img.transient) cache[work.id] = img;
    await fs.writeFile(CACHE, JSON.stringify(cache, null, 1));
    await sleep(1500);
  }

  const own = !img.hosted && copyrightImages[work.id];
  if (own && !own.palette) {
    own.palette = await paletteOf(await fs.readFile(path.join(root, 'local/img', `${work.id}.webp`)));
    await fs.writeFile(path.join(root, 'data/copyright-images.json'), JSON.stringify(copyrightImages, null, 1));
  }
  const palette = own ? own.palette : img.hosted ? img.palette : (work.palette ?? ['#444444', '#888888', '#cccccc']).map((hex, i, a) => ({ hex, weight: +(1 / a.length).toFixed(3) }));
  const { wiki, commons, host, source, palette: _p, ...rest } = work;
  const viewUrl = work.viewUrl ?? img.page ?? (wiki ? `https://en.wikipedia.org/wiki/${wiki}` : null);
  out.push({
    ...rest,
    ...(study[work.id] ?? {}),
    era: era(work.year),
    colours: coloursFromPalette(palette),
    palette: palette.map((p) => p.hex),
    image: img.hosted ? { w: img.w, h: img.h, license: img.license, credit: img.credit, sourceUrl: img.sourceUrl }
      : null,
    // In-copyright picture kept on this computer only (local/img); never published.
    localImage: own ? { w: own.w, h: own.h } : null,
    viewUrl,
  });
}

await fs.writeFile(OUT, JSON.stringify(out));
const noStudy = out.filter((w) => !study[w.id]).map((w) => w.id);
if (noStudy.length) console.log(`No study notes yet for: ${noStudy.join(', ')}`);
for (const id of Object.keys(study)) if (!ids.has(id)) console.log(`Study notes for unknown work: ${id}`);
const noModel = out.filter((w) => study[w.id] && !(study[w.id].influencesModel && study[w.id].prompts.every((p) => p.model))).map((w) => w.id);
if (noModel.length) console.log(`Model answers missing or incomplete for: ${noModel.join(', ')}`);
const hosted = out.filter((w) => w.image).length;
const localOnly = out.filter((w) => w.localImage).length;
console.log(`\n${out.length} works: ${hosted} with images, ${localOnly} with a picture on this computer only, ${out.length - hosted - localOnly} with none -> ${path.relative(root, OUT)}`);
