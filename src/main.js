import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { works } from './lib/graph.js';

// On your own computer only: add personal-use pictures for in-copyright works.
if (import.meta.env.DEV) {
  const local = await fetch('/img-local/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  for (const w of works) if (!w.image && local[w.id]) w.image = { ...local[w.id], local: true };
}

mount(App, { target: document.getElementById('app') });
