/* =====================================================================
   helpers.js: tiny tools that every other file uses.

   Loaded FIRST (see the list at the bottom of index.html), so every
   file after this one can use $, store, pick, shuffle, randInt and esc.

   About how the files share things: these are plain <script> files,
   not "modules". Anything declared at the top level of one file (a
   const, let or function) can be used by the files loaded after it.
   That also means two files must never use the same top-level name.
   ===================================================================== */

// $('board') is short for document.getElementById('board'):
// "find the element on the page whose id is board".
const $ = id => document.getElementById(id);

// store saves small values in the browser (localStorage), so your cards,
// deck and crowns are still there after a reload. Everything is wrapped in
// try/catch because some browsers block storage (for example private
// windows); then we just use the fallback value instead of crashing.
// The 'tabscards:' prefix keeps these saves apart from the other games on
// the same website.
const store = {
  get(key, fallback) {
    try {
      const saved = localStorage.getItem('tabscards:' + key);
      return saved == null ? fallback : JSON.parse(saved);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem('tabscards:' + key, JSON.stringify(value)); } catch {}
  },
};

// pick(['a', 'b', 'c']) returns one item at random.
// Math.random() gives a number from 0 up to (not including) 1.
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// A random whole number from lo to hi, both included: randInt(1, 3) is 1, 2 or 3.
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// shuffle(list) mixes a list into a random order, like shuffling a real deck.
// It walks from the end and swaps each card with a random one before it
// (the "Fisher-Yates shuffle"), which gives every order the same chance.
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// esc('<b>') turns characters that mean something in HTML into safe text,
// so a name can never break the page when we build HTML from strings.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
