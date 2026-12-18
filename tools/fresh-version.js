/* =====================================================================
   fresh-version.js: makes browsers load the NEWEST version of the
   website right after an update, for every game on the site.

   Run it after all the games are built (the deploy workflow does):
     node tools/fresh-version.js dist

   The problem it fixes: GitHub Pages tells browsers to keep ("cache")
   every file for 10 minutes. So for up to 10 minutes after an update,
   a player who opened the game before still gets the OLD game, even if
   they reload the page.

   What it does to every index.html it finds in dist/:
   1. Gives this update a "version": the commit's ID (GitHub sets
      GITHUB_SHA), or the time when run by hand.
   2. Adds ?v=<version> to the page's own .js and .css links. A browser
      treats "game.js?v=abc" and "game.js?v=xyz" as different files, so
      a new version never mixes with old saved files.
   3. Writes version.json (just the version) next to the page, and adds
      a tiny script to the page's <head>: it asks the server for
      version.json, skipping the browser's saved copy. If the page is
      older than the server's version, it reloads itself as
      index.html?v=<new version>. That address is new to the browser,
      so it fetches the new page and everything with it.
   It never reloads twice for the same version, so it can't get stuck
   reloading forever.

   Only the website copy in dist/ is changed. The source files, the
   Claude Artifact and double-clicking index.html are not affected.
   ===================================================================== */

const fs = require('fs');
const path = require('path');

// Adds the version to a built page (see steps 2 and 3 above).
function freshen(html, version) {
  // Step 2: local scripts and stylesheets (not https://, // or data: links).
  html = html.replace(
    /(<(?:script|link)\b[^>]*?\s(?:src|href)=")(?!https?:|\/\/|data:)([^"?#]+\.(?:js|css))(")/gi,
    (m, start, file, end) => `${start}${file}?v=${version}${end}`);
  // Step 3: the version check, as early in the page as possible.
  const check = '<script>/* Loads the newest version after an update: see tools/fresh-version.js */' +
    `window.BUILD_VERSION='${version}';` +
    'fetch("version.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(d){' +
    'if(d&&d.v&&d.v!==window.BUILD_VERSION&&new URLSearchParams(location.search).get("v")!==d.v)' +
    'location.replace(location.pathname+"?v="+encodeURIComponent(d.v)+location.hash)}).catch(function(){});</script>';
  return html.replace(/<head>/i, '<head>\n' + check);
}

// Finds every index.html under a folder (the site and each game's folder).
function pages(dir) {
  let found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found = found.concat(pages(full));
    else if (entry.name === 'index.html') found.push(full);
  }
  return found;
}

function main() {
  const dist = path.resolve(process.argv[2] || 'dist');
  const version = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 12);
  const list = pages(dist);
  for (const file of list) {
    fs.writeFileSync(file, freshen(fs.readFileSync(file, 'utf8'), version));
    fs.writeFileSync(path.join(path.dirname(file), 'version.json'), JSON.stringify({ v: version }) + '\n');
  }
  console.log(`Version ${version} added to ${list.length} pages.`);
}

if (require.main === module) main();
module.exports = { freshen };
