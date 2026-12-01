<script>
  import Thumb from './Thumb.svelte';
  import { works, FACETS, facetValues, worksWith, random } from './graph.js';

  let { filter = null } = $props(); // { key, value } or null
  const facet = $derived(filter && FACETS.find((f) => f.key === filter.key));
  const shown = $derived(filter ? worksWith(filter.key, filter.value) : works);
  const media = facetValues('category');
  const doors = [
    { key: 'mood', label: 'By mood' },
    { key: 'themes', label: 'By theme' },
    { key: 'colours', label: 'By colour' },
    { key: 'era', label: 'By era' },
  ];
  let open = $state(null);
</script>

<header class="intro">
  <h1>Art Supplies</h1>
  <p>Pick anything that catches your eye. Every piece leads to others that share its
    material, mood, colour or idea, so follow the threads and see where you end up.</p>
  <a class="btn" href="#/w/{random()?.id}">Surprise me</a>
</header>

<nav class="doors" aria-label="Ways in">
  <div class="row">
    <a class="chip" class:on={!filter} href="#/">Everything</a>
    {#each media as m}
      <a class="chip" class:on={filter?.key === 'category' && filter.value === m.value}
        href="#/tag/category/{encodeURIComponent(m.value)}">{m.value} <i>{m.count}</i></a>
    {/each}
  </div>
  <div class="row">
    {#each doors as d}
      <button class="chip ghost" class:on={open === d.key || filter?.key === d.key}
        onclick={() => (open = open === d.key ? null : d.key)}>{d.label}</button>
    {/each}
  </div>
  {#if open}
    <div class="row sub">
      {#each facetValues(open) as v}
        <a class="chip small" href="#/tag/{open}/{encodeURIComponent(v.value)}">{v.value} <i>{v.count}</i></a>
      {/each}
    </div>
  {/if}
</nav>

{#if filter}
  <h2 class="showing"><span>{facet?.label}</span> {filter.value} <small>{shown.length} works</small></h2>
{/if}

<main class="wall">
  {#each shown as work (work.id)}
    <div class="cell"><Thumb {work} /></div>
  {/each}
</main>

<style>
  .intro { max-width: 720px; padding: 56px 24px 20px; margin: 0 auto; text-align: center; }
  h1 { font-family: var(--serif); font-size: clamp(2.6rem, 8vw, 4.6rem); margin: 0; letter-spacing: -.02em; font-weight: 500; }
  .intro p { color: var(--dim); font-size: 1.08rem; line-height: 1.55; margin: 14px 0 22px; }
  .doors { padding: 8px 24px 4px; display: grid; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .showing { font-family: var(--serif); font-weight: 500; font-size: 1.9rem; margin: 26px 24px 0; text-align: center; }
  .showing span { display: block; font: 600 .72rem var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--accent); }
  .showing small { display: block; font: .85rem var(--sans); color: var(--dim); margin-top: 4px; }
  .wall { columns: 5 210px; column-gap: 18px; padding: 28px 24px 120px; max-width: 1500px; margin: 0 auto; }
  .cell { margin-bottom: 22px; break-inside: avoid; }
  @media (max-width: 520px) { .wall { columns: 2; column-gap: 12px; padding-inline: 12px; } }
</style>
