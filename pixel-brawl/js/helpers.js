/* =====================================================================
   helpers.js: tiny tools every other file uses.

   This file is loaded first. Everything declared at the top level of
   any js/ file is shared with all the files loaded after it (they are
   plain "classic" scripts, not modules), so names must be unique
   across ALL files.
   ===================================================================== */

// $('id') is short for document.getElementById('id').
const $ = id => document.getElementById(id);

// `store` saves small things (settings, last picks) in the browser's
// localStorage. Every read and write is wrapped in try/catch: storage can
// be blocked (private windows, some school computers), and the game must
// still work then, it just won't remember anything.
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('pixelbrawl:' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('pixelbrawl:' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  },
};

// Keeps v between lo and hi.
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
// A random decimal from a up to b.
const rand = (a, b) => a + Math.random() * (b - a);
// A random whole number from a to b (both included).
const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
// A random item from a list.
const pick = list => list[Math.floor(Math.random() * list.length)];
// Moves a toward b by the fraction t (0 = stay, 1 = arrive).
const lerp = (a, b, t) => a + (b - a) * t;
// Moves v toward target by at most step (used for friction and speed limits).
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
// Degrees to radians (Math.cos and Math.sin want radians).
const rad = deg => (deg * Math.PI) / 180;
