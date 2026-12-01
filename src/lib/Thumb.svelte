<script>
  import { imgSrc } from './graph.js';
  // One work as a clickable tile: its image, or a palette card if we can only link to it.
  let { work, height = null, caption = true, note = '' } = $props();
  const ratio = $derived(work.image ? work.image.w / work.image.h : 0.8);
</script>

<a class="thumb" href="#/w/{work.id}" style:--h={height ? height + 'px' : null} class:fixed={height}>
  {#if work.image}
    <img src={imgSrc(work, true)} alt="{work.title} by {work.artist}" loading="lazy"
      style:aspect-ratio={ratio} style:background={work.palette[0]} />
  {:else}
    <div class="card" style:aspect-ratio={height ? 0.8 : 0.8}
      style:background="linear-gradient(160deg, {work.palette.join(', ')})">
      <span class="card-title">{work.title}</span>
      <span class="card-artist">{work.artist}</span>
      <span class="card-mark" title="Opens on another site">↗</span>
    </div>
  {/if}
  {#if caption && (work.image || note)}
    <span class="cap">{#if work.image}<b>{work.title}</b><br />{work.artist}{/if}{#if note}<em>{note}</em>{/if}</span>
  {/if}
</a>

<style>
  .thumb { display: block; color: inherit; text-decoration: none; break-inside: avoid; }
  img, .card { display: block; width: 100%; border-radius: 4px; transition: transform .25s, box-shadow .25s; }
  .fixed img, .fixed .card { height: var(--h); width: auto; }
  .thumb:hover img, .thumb:hover .card, .thumb:focus-visible img, .thumb:focus-visible .card {
    transform: translateY(-4px) scale(1.02); box-shadow: 0 14px 30px #0009;
  }
  .card { position: relative; display: flex; flex-direction: column; justify-content: flex-end; padding: 12px;
    color: #fff; text-shadow: 0 1px 6px #000b; box-shadow: inset 0 -80px 60px -30px #0008; }
  .card-title { font-family: var(--serif); font-size: 1.05rem; line-height: 1.15; }
  .card-artist { font-size: .75rem; opacity: .9; margin-top: 3px; }
  .card-mark { position: absolute; top: 8px; right: 10px; font-size: .9rem; opacity: .85; }
  .cap { display: block; font-size: .78rem; line-height: 1.3; color: var(--dim); padding: 7px 2px 0; max-width: 100%; }
  .fixed .cap { max-width: 220px; }
  .cap b { color: var(--ink); font-weight: 600; }
  .cap em { display: block; font-style: normal; color: var(--accent); margin-top: 2px; }
</style>
