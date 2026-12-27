// helpers.js: small tools every other file uses.

// $("id") is a short way to find an element on the page.
const $ = id => document.getElementById(id);

// store: saving in the browser. Every read and write is wrapped in try/catch,
// so the game still runs if the browser blocks saving (private windows, for example).
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  },
};
