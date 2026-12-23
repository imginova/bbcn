/* =====================================================================
   helpers.js: small tools that every other file uses.

   All the scripts in js/ are "classic" scripts (not modules), so
   anything declared at the top level here (const, let, function) can be
   used by the files loaded after this one. That's why the load order in
   index.html matters, and why names must be unique across all files.
   ===================================================================== */

// $('id') is a short way to write document.getElementById('id').
const $ = id => document.getElementById(id);

// `store` saves things in the browser (localStorage) so they survive a
// page reload. Every read and write is wrapped in try/catch: in a private
// window, or when the browser blocks storage, localStorage can throw an
// error, and the game should keep working anyway (it just won't remember).
// Values are saved as JSON text, so objects and lists work too.
const store = {
  get(key, fallback) {
    try {
      const text = localStorage.getItem('objshow:' + key);
      return text === null ? fallback : JSON.parse(text);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('objshow:' + key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  },
  del(key) {
    try { localStorage.removeItem('objshow:' + key); } catch (e) { /* storage blocked */ }
  },
};

// Random helpers.
const rand = (lo, hi) => lo + Math.random() * (hi - lo);           // any number from lo up to hi
const randInt = (lo, hi) => Math.floor(rand(lo, hi + 1));          // a whole number from lo to hi (both included)
const pick = list => list[Math.floor(Math.random() * list.length)]; // one random item from a list
const chance = p => Math.random() < p;                              // true with probability p (0.25 = 25%)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));         // keep v between lo and hi

// A shuffled COPY of a list (the original is left alone). This is the
// "Fisher-Yates shuffle": walk backwards, swapping each item with a random
// earlier one, which makes every order equally likely.
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A random number that is usually near 0 and rarely far from it (roughly a
// "bell curve" with most results between -2 and 2). Adding three plain
// random numbers together makes the middle much more likely than the ends.
function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) * 2;
}

// Makes text safe to put inside HTML: a name like "<b>" would otherwise be
// read as a tag. Anything a player can type goes through esc() first.
const esc = s => String(s).replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// 1234 -> "1,234"
const fmt = n => Math.round(n).toLocaleString('en-US');

// The first "character" of a piece of text, as a person sees it. Some
// symbols are made of two code units in JavaScript, so text[0] could cut
// one in half; Array.from splits by whole characters instead.
const firstChar = text => Array.from(String(text).trim())[0] || '';
