<script>
  import { fade } from 'svelte/transition';
  import { flip } from 'svelte/animate';
  import Thumb from './Thumb.svelte';
  import { works, FACETS, valuesOf, imgSrc } from './graph.js';

  let { filters = {} } = $props(); // { facetKey: value }

  const SWATCH = { Red: '#d43c3c', Orange: '#e8892b', Yellow: '#f0cf3a', Green: '#3f9b5b', Blue: '#3b74c9', Purple: '#7d54b8',
    Pink: '#e383b0', Brown: '#8a6240', Black: '#0c0c0c', White: '#f4f4f0', Grey: '#8a8a8a' };
  const ERAS = ['Before 1400', '1400–1799', '1800s', '1900–1944', '1945–1999', '2000 onwards'];
  const MORE = ['genre', 'mood', 'themes', 'elements', 'style', 'materials', 'place'];
  const ARRANGE = [['', 'Wall'], ['category', 'Medium'], ['mood', 'Mood'], ['era', 'Era'], ['colours', 'Colour'], ['themes', 'Theme']];
  const label = (key) => FACETS.find((f) => f.key === key)?.label ?? key;

  const matches = (w, f) => Object.entries(f).every(([k, v]) => valuesOf(w, k).includes(v));
  const shown = $derived(works.filter((w) => matches(w, filters)));

  // How many works you'd get by choosing this value, keeping the other filters.
  function count(key, value) {
    const rest = { ...filters, [key]: value };
    return works.filter((w) => matches(w, rest)).length;
  }
  function options(key, order) {
    const values = order ?? [...new Set(works.flatMap((w) => valuesOf(w, key)))];
    return values.map((value) => ({ value, n: count(key, value), on: filters[key] === value }))
      .filter((o) => order || o.n || o.on)
      .sort((a, b) => (order ? 0 : b.n - a.n));
  }
  function href(key, value) {
    const next = { ...filters };
    if (next[key] === value) delete next[key]; else next[key] = value;
    const q = new URLSearchParams(next).toString();
    return q ? `#/?${q}` : '#/';
  }

  const areas = $derived(options('area', ['expressive', 'design']));
  const media = $derived(options('category').map((o) => ({ ...o, cover: works.find((w) => w.category === o.value && w.image) })));
  const colours = $derived(options('colours', Object.keys(SWATCH)));
  const eras = $derived(options('era', ERAS));
  const maxEra = $derived(Math.max(1, ...eras.map((e) => e.n)));

  let open = $state(null);
  let arrange = $state('');
  const groups = $derived(
    !arrange ? null
      : (arrange === 'era' ? ERAS : [...new Set(shown.flatMap((w) => valuesOf(w, arrange)))])
          .map((value) => ({ value, works: shown.filter((w) => valuesOf(w, arrange).includes(value)) }))
          .filter((g) => g.works.length)
          .sort((a, b) => (arrange === 'era' ? 0 : b.works.length - a.works.length))
  );
  const lucky = $derived(shown.length ? shown[Math.floor(Math.random() * shown.length)] : null);
</script>

<header class="intro">
  <h1>Art Supplies</h1>
  <p>Pick anything that catches your eye. Every piece leads to others that share its
    material, mood, colour or idea, so follow the threads and see where you end up.</p>
</header>

<section class="finder" aria-label="Find works">
  <div class="areas">
    {#each areas as a}
      <a class="area" class:on={a.on} href={href('area', a.value)}>{a.value === 'design' ? 'Design' : 'Expressive'} <i>{a.n}</i></a>
    {/each}
  </div>

  <div class="media">
    {#each media as m (m.value)}
      <a class="tile" class:on={m.on} class:empty={!m.n} href={href('category', m.value)}
        style:background-image={m.cover ? `url(${imgSrc(m.cover, true)})` : null}>
        <span>{m.value}<i>{m.n}</i></span>
      </a>
    {/each}
  </div>

  <div class="duo">
    <div class="block">
      <h2>Colour</h2>
      <div class="dots">
        {#each colours as c}
          <a class="dot" class:on={c.on} class:empty={!c.n} href={href('colours', c.value)} style:--c={SWATCH[c.value]}
            title="{c.value} ({c.n})" aria-label="{c.value}, {c.n} works"></a>
        {/each}
      </div>
    </div>
    <div class="block grow">
      <h2>Time</h2>
      <div class="eras">
        {#each eras as e}
          <a class="era" class:on={e.on} class:empty={!e.n} href={href('era', e.value)}>
            <span class="bar" style:height="{6 + (e.n / maxEra) * 34}px"></span>
            <span class="lab">{e.value}</span>
          </a>
        {/each}
      </div>
    </div>
  </div>

  <div class="more">
    {#each MORE as key}
      <button class="chip ghost" class:on={open === key || filters[key]} onclick={() => (open = open === key ? null : key)}>
        {label(key)}{#if filters[key]}: {filters[key]}{/if}
      </button>
    {/each}
  </div>
  {#if open}
    <div class="values" transition:fade={{ duration: 120 }}>
      {#each options(open) as v (v.value)}
        <a class="chip small" class:on={v.on} href={href(open, v.value)}>{v.value} <i>{v.n}</i></a>
      {/each}
    </div>
  {/if}
</section>

<div class="bar-row">
  <p class="count"><b>{shown.length}</b> {shown.length === 1 ? 'work' : 'works'}
    {#each Object.entries(filters) as [k, v]}
      <a class="pill" href={href(k, v)} title="Remove this filter">{k === 'area' ? (v === 'design' ? 'Design' : 'Expressive') : v} ×</a>
    {/each}
    {#if Object.keys(filters).length > 1}<a class="clear" href="#/">clear all</a>{/if}
  </p>
  <div class="right">
    <span class="seg" role="group" aria-label="Arrange by">
      {#each ARRANGE as [key, name]}
        <button class:on={arrange === key} onclick={() => (arrange = key)}>{name}</button>
      {/each}
    </span>
    {#if lucky}<a class="btn" href="#/w/{lucky.id}">Surprise me</a>{/if}
  </div>
</div>

{#if !shown.length}
  <p class="none">Nothing has all of those at once. Remove a filter to widen the search.</p>
{:else if groups}
  <main class="groups">
    {#each groups as g (g.value)}
      <section class="group" animate:flip={{ duration: 300 }}>
        <h3>
          {#if arrange === 'colours'}<span class="sw" style:background={SWATCH[g.value]}></span>{/if}
          {g.value} <small>{g.works.length}</small>
        </h3>
        <div class="strip">
          {#each g.works as work (work.id)}<Thumb {work} height={170} />{/each}
        </div>
      </section>
    {/each}
  </main>
{:else}
  <main class="wall">
    {#each shown as work (work.id)}
      <div class="cell" in:fade={{ duration: 250 }}><Thumb {work} /></div>
    {/each}
  </main>
{/if}

<style>
  .intro { max-width: 720px; padding: 44px 24px 10px; margin: 0 auto; text-align: center; }
  h1 { font-family: var(--serif); font-size: clamp(2.4rem, 7vw, 4.2rem); margin: 0; letter-spacing: -.02em; font-weight: 500; }
  .intro p { color: var(--dim); font-size: 1.05rem; line-height: 1.55; margin: 12px 0 0; }
  i { font-style: normal; }

  .finder { max-width: 1500px; margin: 0 auto; padding: 18px 24px 0; display: grid; gap: 18px; }
  .areas { display: flex; justify-content: center; gap: 10px; }
  .area { padding: 9px 22px; border-radius: 999px; border: 1px solid #ffffff33; color: var(--ink); text-decoration: none; font-family: var(--serif); font-size: 1.15rem; }
  .area i { font: .75rem var(--sans); opacity: .6; margin-left: 4px; }
  .area.on { background: var(--ink); color: #111; border-color: var(--ink); }

  .media { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 10px; }
  .tile { position: relative; aspect-ratio: 4 / 3; border-radius: 8px; overflow: hidden; background: #2a2a30 center / cover; color: #fff; text-decoration: none;
    display: flex; align-items: flex-end; transition: transform .2s, opacity .2s, filter .2s; outline: 2px solid transparent; outline-offset: 2px; }
  .tile::before { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 30%, #000c); }
  .tile span { position: relative; padding: 8px 10px; font-size: .86rem; font-weight: 600; display: flex; justify-content: space-between; gap: 6px; width: 100%; line-height: 1.15; align-items: flex-end; }
  .tile span i { font-weight: 400; opacity: .7; }
  .tile:hover { transform: translateY(-3px); }
  .tile.on { outline-color: var(--accent); }
  .media:has(.on) .tile:not(.on) { filter: grayscale(.8) brightness(.6); }
  .empty { opacity: .25; pointer-events: none; }

  .duo { display: flex; gap: 34px; flex-wrap: wrap; align-items: flex-end; }
  .block h2 { font: 600 .68rem var(--sans); letter-spacing: .13em; text-transform: uppercase; color: var(--dim); margin: 0 0 10px; }
  .grow { flex: 1; min-width: 300px; }
  .dots { display: flex; gap: 10px; flex-wrap: wrap; }
  .dot { width: 34px; height: 34px; border-radius: 50%; background: var(--c); border: 1px solid #ffffff40; transition: transform .15s; outline: 2px solid transparent; outline-offset: 3px; }
  .dot:hover { transform: scale(1.18); }
  .dot.on { outline-color: var(--accent); transform: scale(1.12); }
  .eras { display: flex; align-items: flex-end; gap: 4px; }
  .era { flex: 1; text-decoration: none; color: var(--dim); text-align: center; font-size: .74rem; }
  .era .bar { display: block; background: #ffffff2e; border-radius: 4px 4px 0 0; transition: background .2s; }
  .era .lab { display: block; padding-top: 6px; border-top: 2px solid #ffffff33; white-space: nowrap; }
  .era:hover .bar { background: #ffffff66; }
  .era.on { color: var(--accent); } .era.on .bar { background: var(--accent); } .era.on .lab { border-color: var(--accent); }

  .more, .values { display: flex; flex-wrap: wrap; gap: 8px; }
  .values { padding: 12px; background: #ffffff0a; border-radius: 10px; }

  .bar-row { position: sticky; top: 0; z-index: 5; display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap;
    max-width: 1500px; margin: 22px auto 0; padding: 12px 24px; background: #101013ee; backdrop-filter: blur(10px); border-bottom: 1px solid #ffffff14; }
  .count { margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--dim); font-size: .92rem; }
  .count b { color: var(--ink); font: 500 1.5rem var(--serif); }
  .pill { background: var(--accent); color: #1a1405; text-decoration: none; padding: 4px 11px; border-radius: 999px; font-size: .8rem; font-weight: 600; }
  .clear { color: var(--dim); font-size: .8rem; }
  .right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .seg { display: inline-flex; background: #ffffff12; border-radius: 999px; padding: 3px; }
  .seg button { all: unset; cursor: pointer; padding: 6px 13px; border-radius: 999px; font-size: .82rem; color: var(--dim); }
  .seg button.on { background: var(--ink); color: #111; font-weight: 600; }
  .seg button:focus-visible { outline: 2px solid var(--accent); }

  .none { text-align: center; color: var(--dim); padding: 60px 24px 160px; }
  .wall { columns: 5 210px; column-gap: 18px; padding: 24px 24px 120px; max-width: 1500px; margin: 0 auto; }
  .cell { margin-bottom: 22px; break-inside: avoid; }
  .groups { max-width: 1500px; margin: 0 auto; padding: 8px 0 120px; }
  .group h3 { font: 500 1.5rem var(--serif); margin: 26px 24px 8px; display: flex; align-items: center; gap: 10px; }
  .group h3 small { font: .8rem var(--sans); color: var(--dim); }
  .sw { width: 18px; height: 18px; border-radius: 50%; border: 1px solid #fff4; }
  .strip { display: flex; gap: 16px; overflow-x: auto; padding: 8px 24px 12px; align-items: flex-start; scrollbar-width: thin; scrollbar-color: #fff3 transparent; }
  .strip > :global(*) { flex: none; }
  @media (max-width: 520px) { .wall { columns: 2; column-gap: 12px; padding-inline: 12px; } .media { grid-template-columns: repeat(3, 1fr); } .seg { overflow-x: auto; max-width: 100%; } }
</style>
