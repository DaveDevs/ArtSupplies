<script>
  import Home from './lib/Home.svelte';
  import Work from './lib/Work.svelte';
  import { byId, imgSrc } from './lib/graph.js';

  const parse = () => {
    const parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent);
    if (parts[0] === 'w' && byId.has(parts[1])) return { work: byId.get(parts[1]) };
    if (parts[0] === 'tag' && parts[2]) return { filters: { [parts[1]]: parts[2] } };
    const q = location.hash.split('?')[1];
    return { filters: q ? Object.fromEntries(new URLSearchParams(q)) : {} };
  };

  let route = $state(parse());
  let trail = $state(JSON.parse(localStorage.getItem('trail') ?? '[]').filter((id) => byId.has(id)));

  function onHash() {
    route = parse();
    if (route.work && trail.at(-1) !== route.work.id) trail.push(route.work.id);
    if (route.work) scrollTo({ top: 0, behavior: 'instant' });
  }
  onHash();
  $effect(() => localStorage.setItem('trail', JSON.stringify(trail)));
  $effect(() => { document.title = route.work ? `${route.work.title} — Art Supplies` : 'Art Supplies — explore art and design'; });

  let strip = $state();
  $effect(() => { trail.length; strip?.scrollTo({ left: strip.scrollWidth, behavior: 'smooth' }); });
</script>

<svelte:window onhashchange={onHash} />

{#if route.work}
  <nav class="top"><a href="#/">← All works</a></nav>
  <Work work={route.work} />
{:else}
  <Home filters={route.filters ?? {}} />
{/if}

{#if trail.length > 1}
  <aside class="trail" aria-label="Your trail">
    <span class="label">Your trail<br /><button onclick={() => (trail = route.work ? [route.work.id] : [])}>clear</button></span>
    <div class="steps" bind:this={strip}>
      {#each trail as id, i (i)}
        {@const w = byId.get(id)}
        <a href="#/w/{id}" title="{w.title} — {w.artist}" class:here={route.work?.id === id && i === trail.length - 1}>
          {#if w.image}<img src={imgSrc(w, true)} alt={w.title} />{:else}<span style:background="linear-gradient(160deg, {w.palette.join(', ')})"></span>{/if}
        </a>
      {/each}
    </div>
  </aside>
{/if}

<style>
  .top { padding: 16px 28px 0; font-size: .9rem; position: relative; z-index: 2; }
  .top a { color: var(--dim); text-decoration: none; }
  .top a:hover { color: var(--ink); }
  .trail { position: fixed; inset: auto 0 0 0; display: flex; align-items: center; gap: 14px; padding: 10px 18px;
    background: #0d0d10e6; backdrop-filter: blur(14px); border-top: 1px solid #ffffff1a; z-index: 10; }
  .label { font-size: .7rem; letter-spacing: .1em; text-transform: uppercase; color: var(--dim); line-height: 1.5; flex: none; }
  .label button { all: unset; cursor: pointer; text-decoration: underline; text-transform: none; letter-spacing: 0; }
  .steps { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; align-items: center; }
  .steps a { flex: none; opacity: .65; transition: opacity .2s; position: relative; }
  .steps a + a::before { content: ''; position: absolute; left: -8px; top: 50%; width: 8px; border-top: 1px solid #fff5; }
  .steps a:hover, .steps a.here { opacity: 1; }
  .steps a.here :is(img, span) { outline: 2px solid var(--accent); outline-offset: 1px; }
  .steps :is(img, span) { display: block; height: 48px; width: auto; min-width: 38px; border-radius: 3px; }
  @media print { .top, .trail { display: none; } }
</style>
