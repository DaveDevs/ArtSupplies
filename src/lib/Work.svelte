<script>
  import Thumb from './Thumb.svelte';
  import { imgSrc, threads, closest, opposites, random, FACETS, valuesOf } from './graph.js';

  let { work } = $props();
  let level = $state('n5');
  // Making tasks, from quickest to biggest. The names describe the size of the job, not a course level.
  const STEPS = [['1', 'Quick start'], ['2', 'Build on it'], ['3', 'Push further'], ['4', 'Big project']];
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

{#snippet answer(a)}
  <dl class="www">
    <dt>What</dt><dd>{a.what}</dd>
    <dt>Where</dt><dd>{a.where}</dd>
    <dt>Why</dt><dd>{a.why}</dd>
  </dl>
{/snippet}

{#snippet model(m)}
  {#key work.id}
    <details class="model">
      <summary>Model answer</summary>
      <div class="lvl n5">{@render answer(m.n5)}</div>
      <div class="lvl higher">{@render answer(m.higher)}</div>
      <p class="mark"><b>1 mark.</b> A point earns its mark when it says <em>what</em>, shows <em>where</em> and explains <em>why</em>.</p>
    </details>
  {/key}
{/snippet}

<article class="work" style:--c0={work.palette[0]} style:--c1={work.palette[1] ?? work.palette[0]} style:--c2={work.palette[2] ?? work.palette[0]}>
  <section class="hero">
    <div class="picture">
      {#if work.image}
        {#key work.id}
          <img src={imgSrc(work)} alt="{work.title} by {work.artist}" width={work.image.w} height={work.image.h} />
        {/key}
        {#if work.image.copyright}
          <p class="credit">© {work.artist}{work.died ? ' estate' : ''} or the rights holder. Shown at reduced size for study, criticism and review.
            {#if work.image.sourceUrl}<a href={work.image.sourceUrl} target="_blank" rel="noopener">Source ↗</a>{/if}</p>
        {:else}
        <p class="credit">Image: <a href={work.image.sourceUrl} target="_blank" rel="noopener">{work.image.credit || 'Wikimedia Commons'}</a> · {work.image.license}</p>
        {/if}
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
      <div><h2>First look</h2><p class="hint">Before you read anything else. There are no wrong answers, but give a reason.</p>
        <ul>{#each work.look as q}<li>{q}</li>{/each}</ul></div>
    {/if}
    {#if work.dig?.length}
      <div><h2>Dig deeper</h2><p class="hint">Starting points for your own research.</p>
        <ul>{#each work.dig as q}<li>{q}</li>{/each}</ul></div>
    {/if}
  </section>

  {#if work.prompts?.length}
    <section class="guide" data-level={level}>
      <header>
        <h2>Study guide</h2>
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected={level === 'n5'} class:on={level === 'n5'} onclick={() => (level = 'n5')}>National 5</button>
          <button role="tab" aria-selected={level === 'higher'} class:on={level === 'higher'} onclick={() => (level = 'higher')}>Higher</button>
        </div>
      </header>
      <p class="hint">
        {#if level === 'n5'}The exam prompts that suit this piece best. At National 5 you <b>comment</b>: say what you see, then what effect it has.
        {:else}The exam prompts that suit this piece best. At Higher you <b>analyse</b>: explain how and why it works, and link it to the influences on the maker.{/if}
        Try your own answer first. Each model answer shows one point worth 1 mark; in the exam you need several for each prompt.
      </p>
      <div class="cards">
        {#each work.prompts as p}
          <div class="card"><h3>{p.label}</h3><p class="lvl n5">{p.n5}</p><p class="lvl higher">{p.higher}</p>
            {#if p.model}{@render model(p.model)}{/if}</div>
        {/each}
        {#if work.influences}
          <div class="card infl"><h3>{level === 'n5' ? 'Influences' : 'Social, cultural and other influences'}</h3><p>{work.influences}</p>
            {#if work.influencesModel}{@render model(work.influencesModel)}{/if}</div>
        {/if}
      </div>
    </section>
  {/if}

  {#if work.tasks && Object.keys(work.tasks).length}
    <section class="make">
      <h2>Make</h2>
      <p class="hint">Things to try on your own in the art room. Start anywhere: the dots show how big each job is.</p>
      <div class="cards">
        {#each STEPS as [key, name], i}
          {#if work.tasks[key]}
            <div class="card">
              <h3><span class="dots" aria-hidden="true">{#each STEPS as _, j}<i class:on={j <= i}></i>{/each}</span>{name}</h3>
              <p>{work.tasks[key]}</p>
            </div>
          {/if}
        {/each}
      </div>
    </section>
  {/if}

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
  .hint { color: var(--dim); font-size: .88rem; margin: 0 0 12px; line-height: 1.45; }
  .hint b { color: var(--ink); }
  .guide, .make { max-width: 1400px; margin: 40px auto 0; padding: 0 28px; }
  .guide header { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 6px; }
  .guide h2, .make h2 { font-family: var(--serif); font-weight: 500; font-size: 1.8rem; margin: 0; }
  .tabs { display: inline-flex; background: #ffffff12; border-radius: 999px; padding: 3px; }
  .tabs button { all: unset; cursor: pointer; padding: 6px 16px; border-radius: 999px; font-size: .88rem; color: var(--dim); }
  .tabs button.on { background: var(--accent); color: #1a1405; font-weight: 650; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; }
  .card { background: #ffffff0d; border: 1px solid #ffffff14; border-radius: 10px; padding: 16px 20px; backdrop-filter: blur(6px); }
  .card h3 { margin: 0 0 8px; font: 600 .72rem var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--accent); display: block; }
  .card p { margin: 0; line-height: 1.55; font-size: .96rem; }
  .model { margin-top: 12px; border-top: 1px dashed #ffffff26; padding-top: 10px; }
  .model summary { cursor: pointer; font-size: .82rem; font-weight: 600; color: var(--accent); list-style: none; display: inline-flex; align-items: center; gap: 6px; }
  .model summary::-webkit-details-marker { display: none; }
  .model summary::before { content: '+'; display: inline-grid; place-content: center; width: 18px; height: 18px; border: 1px solid currentColor; border-radius: 50%; font-weight: 400; }
  .model[open] summary::before { content: '–'; }
  .model[open] summary::after { content: ' (hide)'; font-weight: 400; color: var(--dim); }
  .www { display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; margin: 12px 0 0; font-size: .96rem; }
  .www dt { font: 700 .66rem var(--sans); letter-spacing: .1em; text-transform: uppercase; color: #1a1405; background: var(--accent); border-radius: 4px; padding: 3px 7px; align-self: start; margin-top: 3px; text-align: center; }
  .www dd { margin: 0; font-family: var(--serif); font-size: 1.02rem; line-height: 1.5; color: var(--ink); }
  .model .mark { margin-top: 12px; font-size: .8rem; color: var(--dim); line-height: 1.4; }
  .model .mark b { color: var(--accent); }
  .dots { display: inline-flex; gap: 3px; margin-right: 8px; vertical-align: middle; }
  .dots i { width: 7px; height: 7px; border-radius: 50%; border: 1px solid var(--accent); }
  .dots i.on { background: var(--accent); }
  .card.infl { border-color: color-mix(in srgb, var(--accent) 45%, transparent); }
  .guide[data-level='n5'] .lvl.higher, .guide[data-level='higher'] .lvl.n5 { display: none; }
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
    .think > div, .card { border: 1px solid #999; background: none; break-inside: avoid; }
    .tabs { display: none; }
    .model:not([open]) { display: none; }
    .model summary { color: #000; }
    .www dt { background: none; border: 1px solid #000; color: #000; }
    div.lvl.n5::before, div.lvl.higher::before { display: block; margin-top: 8px; }
    .guide[data-level] .lvl { display: block !important; }
    .lvl.n5::before { content: 'National 5: '; font-weight: 700; }
    .lvl.higher::before { content: 'Higher: '; font-weight: 700; }
    .lvl + .lvl { margin-top: 6px; }
  }
</style>
