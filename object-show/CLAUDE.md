# Object Show Simulator: project handoff

Everything a new Claude session (or a person) needs to keep working on this game. It lives in `object-show/` inside the `bbcn` repo but shares no code with Bare Bones Custom Night. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

A browser game drawn in ASCII: you design your own object (name, symbol, color, stats, personality and more) and play through a season of an "object show" (a cartoon contest where every contestant is a pencil, a ball, a cup...). Each episode: gossip and 2 social moves, a mini-game challenge you actually play, then a vote that sends someone to the Recycle Bin. Added 2026-12-17, on request.

- **Private Artifact link (no analytics):** https://claude.ai/artifact/Cza3zn1vCGWw9qEiEC74Pu
- **Public website (after the PR is merged):** https://imginova.github.io/bbcn/object-show/

## Design choices the owner made (2026-12-17)

- **Look:** ASCII only. Each object is a single symbol plus a color (not a drawing).
- **Stats:** five fixed stats (Strength, Speed, Smarts, Charm, Luck), sliders 1-10. At first there was no point budget; later on 2026-12-17 the owner asked to limit the total, so they now share `STAT_BUDGET` (30) points (computer objects add up to about 20-30). A slider stops where the points run out, and a design saved before the limit is trimmed to fit when it loads (`fitBudget` in `cast.js`: the highest stat loses a point until it fits). Seasons already in progress keep their stats.
- **Challenges are mini-games you play;** social moves are choices. Owner asked for 2D challenges where you move and push people (King of the Platform, Obstacle Course), plus timing, typing, memory and mash/dodge, "also more" (Pop Quiz, Talent Show were added).
- **Format:** a setting: every object for itself, or teams then a merge.
- **Cast:** "a shit ton of different characters with different stat blocks, relations with each other, and strengths and weaknesses based off of their object": 134 catalogue objects in `data.js`, strengths/weaknesses from their traits, starting feelings from traits (`TAG_FEUDS`) and famous pairs (`PAIRS`).
- **Social moves:** Talk, Ally, Drama, Campaign (all four).
- **Eliminated:** the season runs in the background (fast-forward) until a rejoin. A rejoin challenge, you play it; a rejoin vote, the voter algorithms decide and you might come back.
- **Votes:** set per season, and the host can switch before every vote (vote to save / contestant vote / viewer vote to eliminate).
- **Cast size:** 12 to 50.
- **Saving:** autosave after every step, with Continue on the title.

## How it works

- **Vote modes** (`votes.js`): *Vote to save* only counts **fans**; *viewer vote to eliminate* mostly counts **haters** (plus a bit for having few fans); *contestant vote* is decided by each object's feelings (`S.rel`), its alliance's target, and (late in the season) how threatening the options are, weighted by personality (`heart`, `brain`, `loyal`, `chaos` in `PERSONALITIES`). Ties are broken by fans. The same modes pick who returns at a rejoin and who wins the finale (contestant mode in the finale = the jury of eliminated objects, which includes you if you're out).
- **Strength / weakness:** +2 / -2 to the stat the mini-game uses (`effStat`). Computer objects get theirs from traits (`kindsFor`); the player picks theirs.
- **Computer scores:** `simScore` (base 20 + 5.5 per stat point + random wobble). The two 2D games are actually played by every contestant's AI, so their ranking comes from what happens.
- **Places** come from the elimination order (`S.outOrder`), worked out at the finale, so rejoiners don't cause duplicate places.
- **Saved keys** (`objshow:` prefix): `me` (your design), `settings`, `season` (the season in progress), `records`.

## Code layout (load order)

`helpers.js` → `config.js` (tuning numbers) → `data.js` (stats, mini-games, personalities, catalogue, word lists) → `cast.js` (making contestants, relations, sim scores) → `season.js` (state `S`, the phase machine, social actions, fast-forward) → `votes.js` → `minigames.js` (engine + 7 games) → `arena.js` (the two 2D games) → `screens.js` (all drawing) → `input.js` (one click listener on `data-act`, keys, touch pads) → `main.js` (the mini-game loop, which only runs during a mini-game).

## Testing

- No Node on the Windows computer this was built on, so the syntax check runs in CI (the deploy workflow). A tiny PowerShell static server (written to the session scratchpad) served the folder for the browser pane.
- Tested by script in the browser: every mini-game runs to its end with random input; 20 whole seasons (sizes 12-50, both formats, every vote mode, 0-2 rejoins of every type) ran from start to the final standings with correct places; desktop and phone width (no sideways scroll, touch pads show).
- **Not yet play-tested by a person**, and the balance numbers in `config.js` and each game's stat effects are first guesses. The browser pane was hidden during testing, so real-time play (requestAnimationFrame) was only checked by stepping the games by hand.
