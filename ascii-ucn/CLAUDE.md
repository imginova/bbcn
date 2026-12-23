# ASCII Custom Night: Expanded: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**ASCII Custom Night: Expanded** is a free, browser-based **FNAF fan game**: the owner's expanded Ultimate Custom Night, drawn in ASCII art. It was started on 2026-12-22 in the `ascii-ucn/` folder of the BBCN repository (https://github.com/imginova/bbcn, public). The name was the owner's pick.

- **The roster has 87 slots** (the owner's list, all named). Only characters the owner gave a mechanic are in the game: **48** so far. The other 39 come in when the owner sends their mechanics (Withered Freddy, Withered Chica, Withered Foxy, Phantom Foxy, Phantom Puppet, Nightmare Bonnie, Nightmare Chica, Nightmare Fredbear, Nightmare, Plushtrap, Nightmare Mangle, Nightmarionne, Chica's Magic Rainbow, Bidybab, Minireenas, Ennard, Mr. Hugs, Mr. Hippo, Pigpatch, Nedd Bear, Rockstar Chica, Rockstar Foxy, El Chip, Funtime Chica, Scraptrap, Lefty, Scrap Baby, Plush Babies, Glitchtrap, Dreadbear, Grimm Foxy, Freddy Frostbear, Montgomery Gator, Glamrock Chica, Roxanne Wolf, DJ Music Man, Vanny, M.X.E.S., Big Top).
- **Built from** the modern ASCII Nights (`C:\git\ascii-nights`): its look (phosphor green), setup grid, sound engine, flashlight, mask and game loop, rewritten so each character is one self-contained `defChar({...})` (see "How the code is organized").
- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain changes in plain language and avoid jargon.
- **Private Artifact link:** https://claude.ai/artifact/PZmQkUQpmAMAYct4Vm3AXs (only the owner and people they share it with can open it; see "Publishing" below).

## Fan game rules (keep these)

- **It stays free.** No price, ads or donations.
- **It must say it's an unofficial fan game.** The title screen and the top bar say so, with "Not affiliated with Scott Cawthon or Five Nights at Freddy's". Don't remove that, and never name it as if it were an official FNAF game.
- **Nothing is copied from the real games.** The ASCII drawings, sounds, tunes and every line a character says (captions, game over lines) are original. The character names and looks are used on purpose (the owner asked for that).

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **The owner designs the mechanics.** When their notes leave a gap, fill it with the simplest fair rule and mark it as a **default** (see "Defaults" below), so they can change it.
- **If unsure of a character's look or how a mechanic should work, look it up** (on request): official designs from the FNAF wikis (search snippets; the wikis block direct fetches). For "like Frickbears", ask the owner instead (frickbears3.org is unreliable).
- **Anything a character says is a caption** (on request): `say(me, text)`.
- **Failing a character's job is a death** unless the owner said otherwise (owner's choice, 2026-12-22).
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits.
- **A harder challenge loses its ✓:** raise that challenge's `v` in `PRESETS`, only for the challenges the change affects.
- **Never wipe saved progress.** Every saved ✓ stays in `store` (`savedTicks`), even ones this version doesn't know; only `cleared` (the ones shown) is filtered.
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.

## Gameplay

- **The night:** 12 AM to 6 AM, **45 real seconds per hour** (UCN's own length, a default), so 4.5 minutes. The clock shows the time to the minute ("12:37 AM", `clockLabel` in game.js; on request, 2026-12-23), one in-game minute every 0.75 real seconds.
- **Power:** starts at 100%. Each shut door, the vent door, the monitor, the flashlight, the fan and the heater drain `UNIT_DRAIN` (0.2%/s). The mask is free. At 0%: everything shuts off and Freddy gets you 5–13 s later (even if he's off; a default).
- **Heat:** rises `AMBIENT_HEAT` (0.5%/s) every night; the fan cools `FAN_COOL`, the heater heats `HEATER_HEAT`. 100% = you pass out. Bonnie and Jack-O Bonnie speed up with it (`heatFrac()`).
- **Flashlight:** hold `F`, the right mouse button or the button; it lights an oval around the pointer in the office, the doorways AND on the camera picture (`lit(where, r, c)`). Not with the mask on.
- **Mask:** `W` in the office. Can't be worn with the monitor up; the monitor can't go up with it on.
- **Monitor tabs:** CAMS (12 cameras, map, and a row of buttons: Shock, Wind, MUTE, Reboot sound), VENTS (both maps on one screen, as the owner described: the right vent and the left ducts; only on nights with a crawler), SHOP.
- **Right vent** (3 × 4 rooms, `VENTS`): the **vent door** (`R`) closes its end: a crawler hitting it bangs and goes back to the start (a coin). The **controlled shock**: click a vent room; it winds up `VSHOCK_WINDUP` (2.5 s), slows crawlers within 2 rooms and pulls in anyone next door (each crawler's `shock` strength: Mangle 1.6, Springtrap 0.4), then zaps everyone in the room back to the start (a coin each).
- **Left ducts** (3 × 3, `DUCTS`): no door. The **audio lure** (click a room) tugs crawlers toward it by their `lure` (0–1); the **heater** (`Q`) pushes the `heat: true` ones back a room every `HEATER_STEP`. A crawler at the end gets you after `ductWindow` (unless the heater pushes it out in time).
- **Controlled shock on the cameras** (`X`): zaps the camera you're watching (`shocked(me, room)`): Endo-01, Circus Baby, Glamrock Freddy.
- **The drink station** (CAM 10 Kitchen, for the clowns): hold a tap to fill `G.cup`; lower the monitor to hand it over.
- **Fazcoins:** turn up on cameras (`COIN_EVERY`), and one for every clear fend-off (`fended(me)`). **Shop** (`SHOP` in config.js): death coin 15 (3 a night, anyone), battery 5 (stock 5, +10%), **Beartrap** 18 (stock 1, a default; an extra life: the next death is cancelled and that character starts over), **Time faster** 25 (stock 2, +50% clock speed each), and Rockstar Bonnie's guitar.
- **Captions:** `say()` puts the speaker's name and line in a strip UNDER the view for `CAPTION_TIME` (under, so they never cover anything you need to click); the Captions button at the top turns them off (saved). With captions off, the lines a night depends on (the clowns' orders, Candy Cadet, Rockstar Bonnie's reminders) still show as short notes (`psSay` in chars-ps.js).
- **Levels:** 0–20 on the − / + buttons; **level X** (30) only through challenges (`LEVEL_X`, shown as X; − from X goes to 20). `effLevel` (scale 0.5, like ASCII Nights) is applied to every character; the score and challenges use the real levels. `crowdPace` slows everyone's waiting timers on nights with more than 12 on.
- **SP versions** (supercharged, like Five Nights at Frickbear's 3 and Five Gamer Nights; owner, 2026-12-22): an SP switch on the card; `me.sp`. They add no points. The seven reuse the SP ideas the owner approved in Five Gamer Nights, adapted (a default): Bonnet, Shadow Freddy, Endo-01, BB, Toy Freddy, Ballora, Lolbit.

### The characters

See each `desc` in the chars files (shown on the custom night screen and in How to play), and each `stats(lv)` (the Stats view). The custom night and pause info boxes have a **Simple / Stats switch** (on request, 2026-12-22; `infoMode` in screens.js, saved as `infoMode`): Simple shows `desc`, Stats shows a table (`statsHtml`) with the level and what it plays like, the character's own `stats(lv)` rows (made from the same constants as its rules, so they stay true), whether it gives a coin, whether the Mimic can copy it, and the SP state. A character that's OFF shows its numbers at level 10.

**Owner's changes on 2026-12-22 (second round):**
- **Endo-01 is a FNAF 1 character** (he's the bare endoskeleton from FNAF 1): his defChar moved to the end of `chars-fnaf1.js`, `game: 'FNAF 1'`, so he sits after Phone Guy on the grid.
- **Funtime Freddy, Music Man and Ballora never appear in a doorway** (their `door` hooks and doorway drawings were removed). Their cues are his line, the cymbals, and her music; SP Ballora's only visual cue is the banner at the top of the view.
- **Nightmare Freddy works like ASCII Nights'**: Freddles land on the desk; shine each away; if all three sit there for `nfrArrive` (8 s at level 1, 4 s at 20) he comes, the mask must go on within the reaction window and stay on for the rest of the night (taking it off gets you; a power-out clears him; a Mimic copy leaves after 3 s of mask). The bot keeps the mask on while he's in and never takes it off for a camera job (`B.needsMask`).
- **Drawings checked against the official designs:** Sun & Moon (Moon's crescent head, half black, red eyes, nightcap; Sun's rays), Jackie (red curly pigtails, orange spring arms, white clown face, blue diamond box with gold trim and a red bow), the Fruit Punch Clown (red curly hair, orange hat with a flower, a punch-dispenser body with an orange tap and purple valve), the Lemonade Clown and Helpy (both from pictures the owner sent: orange curly hair, a small purple hat with a pink ball, a red grin and a purple-and-orange striped lemonade tub; and a white bear with a purple muzzle, ears and belly, pink cheeks, blue eyes, black bow tie and buttons), Music Man (black, outlined, with a white face, red cheeks and gold cymbals) and Molten Freddy (grey wires, white melted faceplates, blue eyes).

**The owner's exact words kept as cues:** Funtime Freddy's "Bon-Bon, go get him!" (shut his side) and "Let's give him a surprise!" (shut the other side); Candy Cadet's "It was downright terrible" (right door) and "He left us" (left door). Every other line is original.

### Defaults (Claude's choices where the owner's notes were silent; tell the owner, change on request)

- **Systems:** 45 s hours; Freddy is the power-out killer; the controlled shock on the cameras has a 1.5 s cooldown; the vent shock winds up 2.5 s; a beartrap is stock 1; Time faster stacks (+50% each, 2 in stock); 12 cameras with CAMs 8–11 as the back cameras; a "Pour out the cup" button on CAM 10.
- **FNAF 1:** opening the door before Freddy's (or Bonnie's, Chica's) BONK lets them in; Bonnie runs 0.75× (cold) to 2× (hot) Freddy's speed; Chica's cupcake clock only runs with the monitor down.
- **FNAF 2:** BB / JJ take the light / doors for 15 s; paying Toy Freddy gives no coin back; Shadow Freddy kills if not found; SP Toy Freddy comes every hour at 3, 4, 5, 6, 7 coins; SP Shadow Freddy steps aside during Shadow Bonnie's blackout.
- **FNAF 3–4:** Phantom Freddy breaks the fan for 10 s; Crying Child appears on lowering the monitor; Nightmare Foxy stays inside for the rest of the night once in; Jack-O Chica comes in "rolls"; an awake Nightmare BB never times out (he only punishes raising the monitor).
- **Sister Location:** Circus Baby's stages are CAM 7 → CAM 2 → a hall; Ballora builds 5–8 s, loudest 3 s, fades 3 s, and SP Ballora shows her side as a banner (since all sound is off); Funtime Foxy works like ASCII FNAF 2's (reworked on request, 2026-12-23; his 8 challenges went to v3): the sign on CAM 7 shows the exact time of the next show to the minute, a show comes every `ffxGap` (75 s at level 1 to 28 s at level 20, ±20%), you must be watching CAM 7 at showtime (`FFX_GRACE` 1.5 s late is fine), applause and a coin, and no warning beforehand; Bonnet doesn't dodge the mouse; Funtime Freddy gets reaction + 1 s (his cue has to be read).
- **Pizzeria Simulator:** Orville's cards are mouse only; Music Man has 1 round at level 1 to about 3 at X; clowns don't ask within 6 s of each other; Happy Frog follows a playing lure (50% a tick) and waits 1.5 s longer at the duct end; Candy Cadet gives reaction + 1.5 s.
- **Later games:** 8-bit Baby starts on a random system other than the doors and cameras, and the Mimic can't copy her; Glamrock Freddy charges until shocked; Sun & Moon creeps in 3 steps; Jackie stops with one wind; the Flamethrower Endo leaves on his own (no coin).

## Challenges

`PRESETS` in `challenges.js`, in UCN's format (the owner asked for UCN's style, order, format and levels): **Bears Attack 1–3, Pay Attention 1–2, Ladies Night 1–3, Creepy Crawlies 1–2, Nightmares Attack, Springtrapped, Old Friends (UCN's exact lineup, all 13 are in), Chaos 1–3**, then more sets in the same style (on request, "make more custom night presets"): Party Time 1–3, Pizza Party 1–3, Toy Box 1–2, Door Duty 1–2, Mask Up 1–2, Lights On 1–2, Click Frenzy 1–2, Heat Wave 1–2, Mimic's Workshop 1–2, and **48/20** (everyone at 20; its name follows the roster size). Then the **special challenges** (on request: "a good few more being special challenges, some level X, while others SP like Frickbears"): **Mimic Buffet** (the owner's own: the Mimic X, Jackie 10, Bonnie, Freddy, Phone Guy and Mangle at 1), All You Can Eat, Golden Hour, Fox Hunt X, X Marks the Spot, Silent Night (SP Ballora), LOL Overload (SP Lolbit), Endo Vision (SP Endo-01), Shadow Realm (SP Shadow Freddy), Boop Marathon (SP Bonnet), Who Turned Off the Lights? (SP BB), Pay Up (SP Toy Freddy), Mimic Madness. A ✓ needs the exact levels AND SP switches (`matchingPreset`). `FLAVOR` has a line for each. **Pay Up** was changed after the bot test: Rockstar Bonnie 20 → 5 (the guitar plus SP Toy Freddy's visits cost more coins than a night has).

## Balance (the owner asked that most challenges be humanly possible)

`tools/bot.js` is a test bot that plays with a person's limits (not loaded by the game): it acts only on what a player could notice, takes `react` seconds to notice each new thing, does one thing at a time with `gap` seconds between actions and `aim` seconds to move the mouse, and does the most urgent thing first (dropping a long task for something about to go wrong). Profiles: `average` (0.7 / 0.4 / 0.35 s) and `beginner` (1.1 / 0.6 / 0.55 s). Each chars file has a plugin that teaches it those characters: `tools/bot-fnaf2.js`, `bot-fnaf3-4.js`, `bot-sl.js`, `bot-ps.js` (FNAF 1's and the later games' jobs are at the bottom of bot.js). **Load them with script tags** (an indirect eval doesn't make their `const`s global), then `botRun(preset, n, BOT_PROFILES.average)` or `botReport(10)` (results in `window.botResults`, `botTable()`). A full report of all 50 challenges takes about 80 s.

**Results on 2026-12-22** (10 nights each, average / beginner): 33 challenges 10/9–10 or better; Bears Attack 2–3 10/7; Pay Attention 1–2 9/6 and 9/4; Ladies Night 3 10/5; Nightmares Attack 8/6; Springtrapped 9/8; Old Friends 10/8; Chaos 1 8/8; **Chaos 2 8/1**; Pizza Party 3 10/6; Click Frenzy 2 9/4; Pay Up 9/0; Mimic Madness 9/8. **Chaos 3 and 48/20 0/0**: they're the brutal maximums (32 and 48 characters; lowering Chaos 3 to 12 only reached 2/8, mostly power-outs). Ask the owner before softening them.

**What was tuned to get there** (old values are in comments next to each): power drain 0.25 → 0.2; the heater 2.5 → 1.5 %/s heat and pushes every 2 s; coins every 6.5 s, staying 20 s, up to 4 (were 9 / 14 / 3); crowded nights slow waits by (12 / count)^0.75 (was the square root); Sun & Moon's steps and light; Endo-01's wake time; Jackie's unwind time; Shadow Freddy's visits and search time; Phantom Chica, Crying Child and Nightmare BB's times; Rockstar Freddy, Happy Frog, Orville, Music Man; SP Toy Freddy's price. Many fixes were in the bot itself (moving 8-bit Baby off a needed system, `B.free`; not re-noticing a character every time it moves; saving coins for Toy Freddy and the guitar before a beartrap). **When characters are added or changed, add their bot jobs and rerun `botReport`.**

## How the code is organized

`index.html` (a page **fragment**: no doctype/html/head/body), `style.css`, and classic scripts in `js/` loaded in order and sharing the global scope (so **names must be unique across files**): `helpers.js` (`$`, `store` with prefix `asciiucn:`, `pick`, `rand`, `clamp`, `byLevel`), `config.js`, `data.js`, `sound.js`, `art.js`, `game.js`, the six `chars-*.js`, `challenges.js`, `render.js`, `screens.js`, `input.js`, `main.js`.

- **Characters are self-contained.** `defChar({...})` in a chars file adds one to `CHARS` (the custom night order is the order they're added). The top comment of `game.js` lists every part and hook. At night start `newGame` makes one **instance** (`me`) per character above 0 (`spawn`); hooks get `me`. Colors come from each `color` (`addCharColors` in main.js makes the `.c-id` classes), so style.css needs no change for a new character.
- **The Mimic** (`chars-later.js`) copies a character by spawning a second instance with `me.mimic = true`, at the Mimic's level, for one attack: `endCycle(me)` / `fended(me)` end a copy. `look()` draws a copy as the Mimic, `charCls` colors it, and `lose` shows the Mimic's jumpscare and line (or the character's `mimicScare`: Jackie's). `mimic: false` means it can't be copied.
- **Clicks** on the pictures use `hit(me, tag)` classes (`h-<uid>-<tag>`), and overlay buttons use `data-uid` / `data-tag`; both call `press(me, tag)`. They react on mousedown / pointerdown because the pictures are redrawn often.
- `window.asciiUcn` is a test hook (`.state`, `.speed`).

### Gotchas

- **Art is ASCII only.** A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space.
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`, so double-clicking `index.html` works.
- The loop only runs during a night; don't add timers that run outside one.
- Ids some code refers to directly: `fre` (the power-out), `rsb` (the guitar in the shop), `rfr` (shows the heater), `lem` / `fru` (the drink station), `bal` (SP Ballora silences the night), `en1` (SP Endo-01's look), `mim`.

## Hosting

BBCN's `.github/workflows/deploy.yml` (at the repository root, the only place GitHub runs workflows from) also handles this game: a syntax-check step with `working-directory: ascii-ucn`, then `node ascii-ucn/tools/build.js` and `cp -r ascii-ucn/dist dist/ascii-ucn` in the build step. Online at https://imginova.github.io/bbcn/ascii-ucn/ once the branch `add-ascii-ucn` is merged into `main`. `tools/build.js` wraps the fragment in a full page; `dist/` is gitignored. The saves use the prefix `asciiucn:`, so they don't mix with the other games.

## Publishing (the private Artifact link)

Publish `file_path: index.html` with every other file in `files` (`style.css` and all 17 `js/*.js`, each mapped to the same path). From a new session, first `read` the artifact by its URL, then publish with that `url`.

## Testing

- **No Node.js or Python on the Windows computer.** A PowerShell `HttpListener` script (session scratchpad) served the folder at `http://127.0.0.1:8791/` (adding a doctype in front of the fragment) for the browser pane. In a background tab, drive the game yourself: `G.paused = false; update(0.05); renderGame(performance.now())`.
- **Tested on 2026-12-22:** each character alone at level 20 by the bot (both profiles) plus its counters, fails and Mimic copy (each file's author, in the browser); every challenge by the bot; a visual check of all 48 together for overlaps in the office, on the cameras and in the doorways, and at phone width (375 px, no sideways scroll). The overlaps it found were fixed (`layer` 7 for Chica and Bonnet so their click targets are never covered; spots moved for the walkers, Funtime Freddy, Phantom Chica's cupcakes, Rockstar Freddy, Candy Cadet, Helpy, the clowns, Endo-01).
- **Not tested:** the sounds (never heard), balance with a real person, touch play.
- **Characters drawn on top of each other** are decided by `layer` (render.js `byLayer`): Jack-O Bonnie −1, most 0, Helpy 5, Orville 6, Chica and Bonnet 7, Shadow Freddy 10, Jack-O Chica's fog 40.
