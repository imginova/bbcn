# Pixel Brawl: project handoff

This file holds what a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**Pixel Brawl** is a free, browser-based **Smash Bros-style platform fighter** with GBA/SNES-style pixel art, started on 2026-12-30 in the `pixel-brawl/` folder of the BBCN repository (https://github.com/imginova/bbcn, public). You fight **computer opponents only** (1 to 3 CPUs, level 1–9) with stock or timed rules, Smash Balls and Final Smashes.

- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain changes in plain language and avoid jargon.
- **It's an unofficial fan game** ("Not affiliated with Nintendo, SEGA, ..." on the title screen). It stays free. All art is hand-made pixel art in code; nothing is ripped; the music is original.
- **Public website:** https://imginova.github.io/bbcn/pixel-brawl/ (updates when a pull request is merged into `main`).
- **Private Artifact link:** https://claude.ai/artifact/9rxdr5sq42N4CJ4FdhCQQH (only the owner and people they share it with can open it; see "Publishing" below).

## Working agreements

- **Make a plan before big features**, and ask about genuinely ambiguous design choices.
- **Look characters up before drawing them** (owner's rule, 2026-12-31: "look up things going forward"). Open the official art or the wiki and match colours and features. Drawing from memory got Gliscor wrong once. Fandom wikis block automated fetches; Bulbapedia, Wikimon, the BFDI Miraheze wiki, official shops (plush photos) and YouTube thumbnails (`https://i.ytimg.com/vi/<id>/maxresdefault.jpg`) work. The DiEM cartoons are TikTok-only; TikTok's public embed player (`https://www.tiktok.com/player/v1/<video id>`) shows a video's cover picture without a login.
- **Draw the real characters.** Helper agents sometimes refused and made "original" stand-ins; the owner wants the real characters (fan art), so redraw those.
- **Music:** each stage gets an ORIGINAL melody written in the style of that character's games (tempo, mood, rhythm, bass and drums as a reference), never a copied tune. The owner asked for music that's pleasant over minutes (rests in the melody, a lead mostly in octaves 4–5, `vol` around 0.7).
- **Every fighter has all four specials and all three smash attacks**, each a real move (owner's request).
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits. Land changes with a pull request.
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style (explain *why*).

## The roster (10 fighters, each with a home stage)

| # | Fighter (id) | Series | Stage (id) | Notes |
|---|---|---|---|---|
| 1 | Mario (`mario`) | Super Mario | Mushroom Kingdom (`mushroom`) | Basic attacks like Smash; on request made "a little more different from Smash Mario": Fireball, **Cappy** (comes back; one air bounce), **Spin Jump**, **Ground Pound**, hammer forward smash, block-punch up smash (coin), Galaxy spin down smash, dive forward air, stomp down air (bounces off), **Super Star** Final Smash. THE EXAMPLE file to copy. Bullet Bill hazard. |
| 2 | Bandana Dee (`bandanadee`) | Kirby | Castle Dedede (`dededegate`) | Spear moves; 4 jumps; Waddle Copter float; Moon Drop spike; Spear Rain Final Smash (invented). Warp Star platform, Gordo hazard. |
| 3 | Knuckles (`knuckles`) | Sonic | Angel Island (`angelisland`) | Glides; Homing Attack, Spin Dash (hold to rev), Spiral Upper, Dig; Super Knuckles. Quake hazard. |
| 4 | Gliscor (`gliscor`) | Pokémon | Route 206 (`route206`) | Drawn from Bulbapedia's art, mostly from the front: blue-lavender, yellow eyes, red striped arms with huge pincers, black wings **always joined to the arms like a bat's** (owner's request), arms joined to the collar, two-barbed tail it balances on. Only moves Gliscor learns; Poison Heal (`poisonHeal: true`) plus a Toxic Orb self-poison; glides; Guillotine. Sandstorm hazard. |
| 5 | Agumon (`agumon`) | Digimon | File Island (`fileisland`) | Drawn from Wikimon's art. Baby Flame (hold for Baby Burner), Triple Baby Flame, Uppercut, Agumon Dive; Warp Digivolution (Greymon's Mega Flame, WarGreymon's Gaia Force). Telephone booths; Shellmon (from its official art) fires Hydro Pressure. |
| 6 | Pencil (`pencil`) | BFDI | Goiky (`goiky`) | Drawn from the BFDI wiki: **eraser on top, point at the bottom**, wider metal band, face mid-body (one tall oval eye, a two-row toothy grin opening at her front edge), arms low on her body, black stick limbs. Eraser bonks (up attacks, forward smash), point-first dash and down air. **Specials are real show moments** (owner asked for accurate specials, 2026-12-31): pink **Paint Shooter** ("Meaty"), **Pepper Spray** (used on Pin; stun once per 3 s), **"Lightning, zap them!"** (BFB 1), **Pencil's Punishment Bowl** trap (TPOT finale), Final Smash **2012 Leafy Detector** (TPOT finale: the Moon crashes onto the nearest foe and Match climbs out). The EXIT hazard pulls gently. 3 jumps. |
| 7 | Test Tube (`testtube`) | Inanimate Insanity | Test Tube's Lab (`secretlab`) | Drawn from the official plush and a video thumbnail: thick pale blue rim, green liquid with eyebrows, wide-set eyes and a big D smile, black stick limbs, no lab coat. **Specials are real inventions** (looked up 2026-12-31): **Tranquilizing Tracking Dart Blaster** (S2 "Mine Your Own Business"; a homing dart that stuns once per 3 s), **Bot** (full-size, rams forward; his exact look wasn't found, so he's drawn as a robot with a pink bow for Bow), **the Flying Buddy** (S2 "Hatching the Plan": the Dr. Fizz soda-machine rocket with a propeller), **Experiment 626** (S2 "Tri Your Best": she drinks it and splits; her copy repeats her next attack), Final Smash **Time Machine Calculator** (S2 "Alternate Reality Show": a portal pulls foes in and throws them out). Her lab is under the Dr. Fizz machine. Bursting vat hazard. |
| 8 | Tan & Tanner (`tantanner`) | DiEM Archive | The Twins' Room (`twinsroom`) | One **duo** fighter (owner's choice): you control Tan, Tanner copies 8 frames later; each hit ×0.7 (`DUO_MUL`). **If Tan is KO'd while Tanner is fighting, you switch to Tanner** (owner's request; `swapToPartner` in `fighter.js`); the stock is lost when the last one falls. Phone Toss (nerfed on request), **Scooter: they tear open a giant candy and a Razor scooter pops out** (owner's request), Twin Toss, Lock In; Final Smash **Grandpawpi** (the grandpa from DiEM's "Grandpa Zoomer" TikTok: giant, bald with grey tufts, sleepy, purple shorts) rolls across the stage on his wheeled table. Moves are drafts the owner may change. RC car hazard. |
| 9 | Giggle (`giggle`) | DiEM Archive | Roy's Lair (`roylair`) | White demon. The owner said he's **"the 17 black guy"**: his gambling is roulette, always on 17 black (neutral special 17 Black: a wheel spin, 17 black = strong chip; Final Smash All on 17 Black). He must NOT use the Gambling Guy's lines ("LET'S GO GAMBLING", "aw dang it", "I can't stop winning"). Spinning roulette platform. |
| 10 | Gambling Guy (`gambler`) | raxdflipnote | Flipnote Casino (`casino`) | Blue Flipnote stick figure; "LET'S GO GAMBLING!" slot spin ($$$ coins, △△△ spikes, ○○○ heal, else "aw dangit"), Button Slam, Scribble Line, Slot Trap; JACKPOT. Jackpot coin-rain hazard. |

Not available online: anything about DiEM's Roy beyond his plushie (diemarchive.com sells Roy, Giggle, Tan, Tanner, Salem and the Rage Bait Goblin).

## How the code is organized

Same style as the other games: `index.html` is a page fragment (no skeleton), plain classic scripts sharing globals, loaded in order. **Each fighter and stage file is wrapped in `(() => { ... })();`** so its names stay private.

- `js/helpers.js` (`$`, `store`, `clamp`, `rand`, `pick`), `js/config.js` (all tuning numbers: knockback formula from Smash Ultimate, shields, ledges, CPU levels, `MUSIC_VOLUME`), `js/sprites.js` (pixel art: a sprite is rows of palette letters; `compose`, `mirror`, `anchored`, `rect`, `circle`, `pxText`, `layerCanvas`, `tileSprite`), `js/sound.js` (Web Audio sounds and the `music` looper; music goes through its own quieter, low-pass-filtered channel and has its own on/off button), `js/registry.js` (**the header documents the whole fighter / move / projectile / stage format**), `js/fighters/*.js`, `js/stages/*.js`, `js/physics.js`, `js/combat.js`, `js/fighter.js` (states, moves, ledges, KOs, the duo switch), `js/ai.js` (CPUs read each move's hitboxes to pick moves; `RUN_CHOICES` adds the dash attack while running; offstage mid-attack they only steer, so they keep their jump and up special), `js/input.js`, `js/render.js`, `js/screens.js`, `js/main.js` (the 60 fps loop runs only during a fight; `window.pixelBrawl` test hook).
- To add a fighter or stage: write the file (copy `mario.js` / `mushroom.js`), then add its `<script>` line to `index.html` before `js/physics.js`. `tools/build.js` and the syntax check read the list from `index.html`.
- Engine notes: teammates (the duo) can share a ledge; the duo partner can't fire a special right after the leader's Final Smash; projectiles can't be hit by attacks (the Slot Trap checks hitboxes itself).

## Testing

- No Node.js on the Windows computer used so far: test in **headless Edge**. The session's scratchpad had `check.ps1` (loads the engine + Mario + one fighter/stage, checks the data, runs 5 CPU fights with drawing, reports crashes, self-destructs and move use), `sheet.ps1` (sprite-sheet screenshot) and `shot.ps1` (moments of one move). They're not in the repo; rebuild them if needed (a temporary `_check-<id>.html` next to `index.html` that appends a test script and writes its result to `document.title`, read with `--dump-dom`).
- The browser pane can serve the folder with a tiny PowerShell `HttpListener` server (the desktop app opens local files as `data:` pages, which can't load `js/`).
- Last full check (2026-12-31): every fighter passes with 0 errors and 0–2 self-destructs per ~22 falls; every fighter vs a random one on its own stage plus a 4-player free-for-all ran with no errors.
- Known: the CPU rarely uses jabs, up tilts and down tilts (it prefers stronger moves). Nothing has been play-tested by a person yet, and the sounds and music haven't been heard by Claude.

## Publishing (the private Artifact link)

Publish `file_path: index.html` with `style.css` and every script in `files`, each mapped to the same path (including `js/fighters/*.js` and `js/stages/*.js`). From a new session, first `read` the artifact by its URL, then publish with that `url`. The Artifact tool only reads files under the session's working folder or its scratchpad, so when the game is in a separate worktree, copy `index.html`, `style.css` and `js/` into a scratchpad folder and publish from there with `root` set to it.
