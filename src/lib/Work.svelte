<script>
  import Thumb from './Thumb.svelte';
  import { threads, closest, opposites, random, FACETS, valuesOf } from './graph.js';

  let { work } = $props();
  const routes = $derived(threads(work));
  const near = $derived(closest(work));
  const far = $derived(opposites(work));
  const dates = $derived(work.born ? ` (${work.born}–${work.died ?? ''})` : '');
  const facts = $derived(
    [
      ['Made', work.yearLabel ?? work.year],
      ['Medium', work.category],
      ['Materials', valuesOf(work, 'materials').join(', ')],
      ['Technique', valuesOf(work, 'technique').join(', ')],
      ['Style', valuesOf(work, 'style').join(', ')],
      ['Size', work.size],
      ['From', work.place],
      ['Find it', work.where],
    ].filter(([, v]) => v)
  );
  const why = (list) => list.slice(0, 3).map((s) => s.value).join(' · ');
</script>

<article class="work" style:--c0={work.palette[0]} style:--c1={work.palette[1] ?? work.palette[0]} style:--c2={work.palette[2] ?? work.palette[0]}>
  <section class="hero">
    <div class="picture">
      {#if work.image}
        {#key work.id}
          <img src="img/{work.id}.webp" alt="{work.title} by {work.artist}" width={work.image.w} height={work.image.h} />
        {/key}
        <p class="credit">Image: <a href={work.image.sourceUrl} target="_blank" rel="noopener">{work.image.credit || 'Wikimedia Commons'}</a> · {work.image.license}</p>
      {:else}
        <div class="linkcard" style:background="linear-gradient(160deg, {work.palette.join(', ')})">
          <p>This piece is still in copyright, so we can't show it here. These are its colours.</p>
          {#if work.viewUrl}<a class="btn" href={work.viewUrl} target="_blank" rel="noopener">See the real thing ↗</a>{/if}
        </div>
      {/if}
    </div>

    <div class="sheet">
      <p class="kind">{work.area === 'design' ? 'Design' : 'Expressive'} · {work.category}</p>
      <h1>{work.title}</h1>
      <p class="by"><a href="#/tag/artist/{encodeURIComponent(work.artist)}">{work.artist}</a>{dates}</p>
      <p class="about">{work.about}</p>
      <dl>
        {#each facts as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}
      </dl>
      <div class="swatches" aria-label="Main colours">
        {#each work.palette as c}<span style:background={c} title={c}></span>{/each}
      </div>
      <p class="actions">
        <button class="chip ghost" onclick={() => print()}>Print fact sheet</button>
        {#if work.image && work.viewUrl}<a class="chip ghost" href={work.viewUrl} target="_blank" rel="noopener">Read more ↗</a>{/if}
      </p>
    </div>
  </section>

  <section class="think">
    {#if work.look?.length}
      <div><h2>Look closely</h2><ul>{#each work.look as q}<li>{q}</li>{/each}</ul></div>
    {/if}
    {#if work.try?.length}
      <div><h2>Try it yourself</h2><ul>{#each work.try as q}<li>{q}</li>{/each}</ul></div>
    {/if}
  </section>

  <section class="next">
    <h2 class="big">Where next?</h2>

    <div class="thread">
      <h3><span>Closest relatives</span> Shares the most with this</h3>
      <div class="strip">{#each near as n (n.work.id)}<Thumb work={n.work} height={170} note={why(n.why)} />{/each}</div>
    </div>

    {#each routes as t (t.key + t.value)}
      <div class="thread">
        <h3><span>{t.label}</span>
          <a href="#/tag/{t.key}/{encodeURIComponent(t.value)}">{t.value}</a>
          <small>{t.works.length} more</small></h3>
        <div class="strip">{#each t.works.slice(0, 10) as w (w.id)}<Thumb work={w} height={150} />{/each}</div>
      </div>
    {/each}

    <div class="thread">
      <h3><span>Jump</span> Something completely different</h3>
      <div class="strip">{#each far as w (w.id)}<Thumb work={w} height={150} />{/each}
        <a class="btn lucky" href="#/w/{random(work.id)?.id}">Surprise me</a></div>
    </div>
  </section>
</article>

<style>
  .work { background:
      radial-gradient(70vw 60vh at 15% 0%, color-mix(in srgb, var(--c0) 45%, transparent), transparent 70%),
      radial-gradient(60vw 60vh at 95% 10%, color-mix(in srgb, var(--c1) 35%, transparent), transparent 70%),
      radial-gradient(60vw 50vh at 50% 60%, color-mix(in srgb, var(--c2) 14%, transparent), transparent 70%);
    padding-bottom: 130px; }
  .hero { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(300px, 1fr); gap: 44px; max-width: 1400px; margin: 0 auto; padding: 28px 28px 10px; align-items: start; }
  .picture img { display: block; max-width: 100%; max-height: 80vh; width: auto; height: auto; margin: 0 auto; border-radius: 3px; box-shadow: 0 30px 80px #000c; animation: arrive .45s ease-out; }
  @keyframes arrive { from { opacity: 0; transform: scale(.97); } }
  .credit { font-size: .7rem; color: var(--dim); text-align: center; margin: 12px 0 0; }
  .credit a { color: inherit; }
  .linkcard { aspect-ratio: 4 / 3; border-radius: 6px; display: grid; place-content: center; justify-items: center; gap: 18px; padding: 30px; text-align: center; color: #fff; text-shadow: 0 1px 8px #000a; box-shadow: 0 30px 80px #000c, inset 0 0 120px #0006; }
  .linkcard p { max-width: 30ch; margin: 0; font-size: 1.05rem; line-height: 1.45; }
  .kind { font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); font-weight: 600; margin: 8px 0 10px; }
  h1 { font-family: var(--serif); font-weight: 500; font-size: clamp(2rem, 4.4vw, 3.4rem); line-height: 1.05; margin: 0; letter-spacing: -.01em; }
  .by { font-size: 1.15rem; margin: 10px 0 20px; color: var(--dim); }
  .by a { color: var(--ink); }
  .about { font-size: 1.05rem; line-height: 1.6; max-width: 56ch; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 7px 18px; margin: 22px 0; font-size: .92rem; }
  dt { color: var(--dim); } dd { margin: 0; }
  .swatches { display: flex; height: 26px; border-radius: 4px; overflow: hidden; max-width: 320px; }
  .swatches span { flex: 1; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 20px; }
  .think { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 22px; max-width: 1400px; margin: 34px auto 0; padding: 0 28px; }
  .think > div { background: #ffffff0d; border: 1px solid #ffffff14; border-radius: 10px; padding: 20px 24px; backdrop-filter: blur(6px); }
  .think h2 { font-family: var(--serif); font-weight: 500; font-size: 1.4rem; margin: 0 0 10px; }
  .think ul { margin: 0; padding-left: 1.1em; line-height: 1.55; }
  .think li + li { margin-top: 8px; }
  .next { max-width: 1400px; margin: 54px auto 0; }
  .big { font-family: var(--serif); font-weight: 500; font-size: 2.2rem; margin: 0 28px 6px; }
  .thread { margin-top: 26px; }
  h3 { margin: 0 28px 10px; font: 500 1.25rem var(--serif); display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
  h3 span { font: 600 .68rem var(--sans); letter-spacing: .13em; text-transform: uppercase; color: var(--accent); }
  h3 a { color: var(--ink); text-underline-offset: 4px; }
  h3 small { font: .8rem var(--sans); color: var(--dim); }
  .strip { display: flex; gap: 16px; overflow-x: auto; padding: 8px 28px 12px; scrollbar-width: thin; scrollbar-color: #fff3 transparent; align-items: flex-start; }
  .strip > :global(*) { flex: none; }
  .lucky { align-self: center; margin-left: 8px; }
  @media (max-width: 820px) { .hero { grid-template-columns: 1fr; gap: 22px; padding: 16px; } .picture img { max-height: 62vh; } }

  @media print {
    .work { background: none; padding: 0; }
    .next, .actions, .credit a::after { display: none; }
    .hero { grid-template-columns: 1fr 1fr; gap: 20px; padding: 0; }
    .picture img { box-shadow: none; max-height: 45vh; animation: none; }
    .think > div { border: 1px solid #999; background: none; }
  }
</style>
