/* =====================================================================
   helpers.js: tiny tools that every other file uses.

   Loaded FIRST (see the list at the bottom of index.html), so every
   file after this one can use $, store, pick and rand.

   About how the files share things: these are plain <script> files,
   not "modules". Anything declared at the top level of one file (a
   const, let or function) can be used by the files loaded after it.
   That also means two files must never use the same name.
   ===================================================================== */

// $('clock') is short for document.getElementById('clock'):
// "find the element on the page whose id is clock".
const $ = id => document.getElementById(id);

// store saves small values in the browser (localStorage), so they are
// still there after a reload: which days you've finished, and mute.
// Everything is wrapped in try/catch because some browsers block storage
// (for example private windows). Then we just use the fallback value
// instead of crashing. The "frednomalies-sit:" in front of every key keeps
// this game's saves apart from the other games on the same website.
const store = {
  get(key, fallback) {
    try {
      const saved = localStorage.getItem('frednomalies-sit:' + key);
      return saved == null ? fallback : JSON.parse(saved);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem('frednomalies-sit:' + key, JSON.stringify(value)); } catch {}
  },
};

// pick(['a', 'b', 'c']) returns one item at random.
// Math.random() gives a number from 0 up to (not including) 1.
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// A random number between lo and hi, for example rand(3, 6) could be 4.27.
const rand = (lo, hi) => lo + Math.random() * (hi - lo);

// Pick from a "weighted" list: weightedPick({ a: 2, b: 1 }) returns 'a' twice as often as 'b'.
// Add up all the weights, roll a number below that total, then walk the list until the roll is used up.
function weightedPick(weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let roll = Math.random() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of entries) {
    roll -= w;
    if (roll < 0) return key;
  }
  return entries.length ? entries[entries.length - 1][0] : null;
}
