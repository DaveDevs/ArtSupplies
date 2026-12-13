import catalogue from '../generated/catalogue.json';

// On your own computer only (npm run dev): show the in-copyright pictures kept
// in local/img. They are never part of the published site.
if (import.meta.env.DEV) {
  for (const w of catalogue) {
    if (!w.image && w.localImage) w.image = { ...w.localImage, local: true, sourceUrl: w.viewUrl };
  }
}

// Rule: a work is only listed if we can show a picture of it.
export const works = catalogue.filter((w) => w.image);
export const byId = new Map(works.map((w) => [w.id, w]));

// The properties pupils can travel along. `key` is a field on each work;
// values may be a single string or a list.
export const FACETS = [
  { key: 'area', label: 'Area', hidden: true },
  { key: 'category', label: 'Medium' },
  { key: 'genre', label: 'Subject' },
  { key: 'materials', label: 'Material' },
  { key: 'technique', label: 'Technique' },
  { key: 'style', label: 'Style' },
  { key: 'elements', label: 'Visual element' },
  { key: 'mood', label: 'Mood' },
  { key: 'themes', label: 'Theme' },
  { key: 'colours', label: 'Colour' },
  { key: 'era', label: 'Era' },
  { key: 'place', label: 'Place' },
  { key: 'artist', label: 'Maker' },
];

export const imgSrc = (w, thumb) => `${w.image.local ? 'img-local' : 'img'}/${w.id}${thumb ? '-t' : ''}.webp`;

export const valuesOf = (work, key) => [work[key]].flat().filter(Boolean);

// index[facetKey][value] -> works
const index = {};
for (const f of FACETS) {
  index[f.key] = {};
  for (const w of works) for (const v of valuesOf(w, f.key)) (index[f.key][v] ??= []).push(w);
}

export const worksWith = (key, value) => index[key]?.[value] ?? [];
export const facetValues = (key) =>
  Object.entries(index[key]).map(([value, list]) => ({ value, count: list.length })).sort((a, b) => b.count - a.count);

/** What two works have in common, as [{label, value}]. */
export function shared(a, b) {
  const out = [];
  for (const f of FACETS.filter((f) => !f.hidden)) {
    const bv = new Set(valuesOf(b, f.key));
    for (const v of valuesOf(a, f.key)) if (bv.has(v)) out.push({ label: f.label, value: v });
  }
  return out;
}

// Stable shuffle so a work's neighbours don't jump around between visits.
function seeded(list, seed) {
  let s = [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Every route out of a work: one thread per tag it carries that others share. */
export function threads(work) {
  const out = [];
  for (const f of FACETS.filter((f) => !f.hidden)) {
    for (const value of valuesOf(work, f.key)) {
      const others = worksWith(f.key, value).filter((w) => w.id !== work.id);
      if (others.length) out.push({ key: f.key, label: f.label, value, works: seeded(others, work.id + value) });
    }
  }
  return out;
}

export function closest(work, n = 6) {
  return works
    .filter((w) => w.id !== work.id)
    .map((w) => ({ work: w, why: shared(work, w) }))
    .sort((a, b) => b.why.length - a.why.length)
    .slice(0, n);
}

/** Works with the least in common: a deliberate jolt. */
export function opposites(work, n = 6) {
  const scored = works.filter((w) => w.id !== work.id).map((w) => ({ w, s: shared(work, w).length }));
  const min = Math.min(...scored.map((x) => x.s));
  return seeded(scored.filter((x) => x.s <= min + 1).map((x) => x.w), work.id + 'opp').slice(0, n);
}

export const random = (notId) => {
  const pool = works.filter((w) => w.id !== notId);
  return pool[Math.floor(Math.random() * pool.length)];
};
