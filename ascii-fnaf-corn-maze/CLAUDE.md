# ASCII FNAF: Corn Maze: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**ASCII FNAF: Corn Maze** is a free, browser-based **FNAF fan game** in ASCII art and the owner's own design: a security office in the middle of a corn maze, with 16 characters plus Devil Freddy, **six story nights** (characters join a few at a time) and a **custom night**. It's the third game of the owner's expanded series, after [ASCII FNAF 1: Expanded](../ascii-fnaf-1-expanded/) and [ASCII FNAF 2: Expanded](../ascii-fnaf-2-expanded/), and was made on 2026-12-30 in the `ascii-fnaf-corn-maze/` folder of the BBCN repository (https://github.com/imginova/bbcn, public), on the branch `add-corn-maze`, by copying FNAF 2: Expanded's code (screens, nights, challenges, small font from Line 2) and rewriting the rules, art, sounds and look.

- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain in plain language.
- **Private Artifact link:** https://claude.ai/artifact/QtZwxpzm8zJV4nKk6vvwfw (only the owner and people they share it with can open it; see "Publishing" below).
- **Public site:** https://imginova.github.io/bbcn/ascii-fnaf-corn-maze/ once merged into `main` (`.github/workflows/deploy.yml` checks and builds it).
- **Its own saves:** prefix `asciifnaf_maze:` (`store` in `helpers.js`): `levels`, `nightsBeaten`, `best`, `cleared` (challenge ✓s as "Name v1"), `kills`, `muted`. Never mix with the other games' prefixes.

## Fan game rules (keep these)

- It stays free. It says it's an unofficial fan game ("Not affiliated with Scott Cawthon or Five Nights at Freddy's") on the title and the top bar.
- Nothing is copied from the real games: the drawings, sounds and tunes are all original. The character names are used on purpose.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email in files or commits. Land changes with a pull request into `main` (`gh` isn't installed on the Windows computer: push the branch and give the owner the compare link).
- **A harder or reworked challenge loses its ✓:** raise that challenge's `v` in `PRESETS`, only for the challenges the change affects.
- **Never wipe saved progress.** The only saved ✓s the game may drop are older versions of a challenge whose `v` went up (`outdated` in `game.js`). `nightsBeaten` only ever goes up. Everything else in `store` stays.
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.
- **Defaults chosen by Claude are flagged** (below), so the owner can change them.
- **The owner plays Nights 1–6 of each game as it's made**, and the custom nights only once the whole series is done (said 2026-12-30). Expect night feedback first; challenge feedback later.

## The owner's design (2026-12-30)

**Setting and mechanics (owner):** "Fnaf: corn maze guard". The cameras are **more scattered**, so you get less of an idea of where people are; you can **turn to either door or to the back** of the office; **2 doors, cameras, turning around, heat, and a noise mechanic**. The maze's other gimmick is Devil Freddy: he stands outside the maze on the outer camera holding a **schedule of everyone who doesn't start in the maze**, and there's a **whistle each time someone enters**. The roster and each character's rule are the owner's (see the table).

**Answers to Claude's questions:** Claude makes up the night order; the heat **rises over time and the fan cools it** (you pass out at the top); once Glitchtrap Handpuppet's flips are used up, the cameras are locked **for the rest of the night**; the name **"ASCII FNAF: Corn Maze"**. The series rules carry over: small font, plain camera numbers, challenges from about Night 4 to harder than Night 6.

**Night order (Claude's, on request):** Night 1 Jack in the Box, Grimm Foxy, Plush Babies (turning around, winding, a door, the flashlight). Night 2 + Jack-O Bonnie, Vampire Helpy, Pumpkin Bonnie (heat and the fan, clicking posters, shining a camera). Night 3 + Dreadbear, Scrap Plushbabies, Drawkill Freddy (noise, power, both doors). Night 4 + Catrina Toy Chica, Masked Plush Babies, Golden Ignited Freddy, Purple Grimm Foxy (keeping quiet, the windows). Night 5 + Hard Mode Glitchtrap, Glitchtrap Handpuppet, 8-bit Grimm Foxy (the camera tricksters). Night 6 everyone. The night card shows a one-line tip for each new character (`TIPS` in `data.js`); Night 1's also points at Devil Freddy on CAM 1.

## How a night works

- **Clock:** 12 AM to 6 AM, `HOUR_SECONDS` (30) per hour; a night card first (the clock waits).
- **Looking around, like Frickbears** (on request 2026-12-31: "have the front, left, and right work like in frickbears with turning around mapped to shift and doors to a and d"; the owner chose mouse panning and an aimed flashlight). The office is ONE wide picture, `PANO_W` (180) columns: the left wall (`SECTION.left`, `SIDE_W` 58 wide), the front (`SECTION.front`, `FRONT_W` 64) and the right wall (`SECTION.right`, 58), built by `sideGrid` and `frontGrid` and pasted side by side by `panoGrid` with a corner line between them and one floor across. You see `VIEW_W` (84) columns of it from `G.pan` (0 = all the way left, `PAN_MAX` = 96 = all the way right; it starts at `FRONT_PAN` (48), the desk in the middle with the edge of each doorway showing). **Made more compact on request (2026-12-31, "make the main part of the office more compact")**: each part used to be 84 wide (252 in all, `PAN_MAX` 168); the side posters now hang under the windows (`SIDE[side].poster`, `.label`). Holding the mouse in the outer `PAN_EDGE` (20%) of the picture, holding ← / →, or holding the Look buttons slides the view `PAN_SPEED` (110, was 140 when wider; about 0.9 s wall to wall) columns a second (`panMouse` / `panKey` / `panButton`, `updatePan`, which runs even during the night card). `G.view` is `office` or `back`; **Shift** (or the Turn around button) flips between them (`toggleTurn`). Turning puts the monitor down; raising the monitor turns you back to the office; a power-out turns you to the office. The bottom row says what's still to the left / right and Shift. (Until then the office was four separate views, front / left / right / back, turned with A / D / S, with the doors on Q / E.)
- **Doors:** A / D (on request), any time, even with the monitor up or turned around. Closing a door on a Scrap Plushbabies pile clears it for `SCRAP_COST` (3%, owner).
- **Flashlight, aimed with the mouse:** hold F, the right mouse button or the button. In the office it lights the **spot you point at** (`aim` from `updateAim` in `input.js`; `aimedSpot`, `litSpot` in `game.js`; the spots are `LIGHT_SPOTS` in `art.js`: each window and doorway, the top of the desk, under the desk, and `BACK_LIGHT_SPOTS.back` behind you). Pointing anywhere inside a spot lights all of it. A soft circle follows the pointer (`#beam`; the loop redraws every frame while the light is on). On the monitor it lights the camera you're watching (`litCam`). Doorways and windows are dark: without the light only eyes show (`eyesOnly`), except Jack-O Bonnie, who glows.
- **Power:** 100%. The monitor, each closed door, the fan and the flashlight drain `UNIT_DRAIN` (0.2%/s). At 0%: doors open, everything shuts off and Grimm Foxy gets you after 5–13 s (even if he's off; a default).
- **Heat:** starts 65°, rises `HEAT_RISE` (0.4°/s, so 120° by about 4:30 AM with no fan), the fan (X) takes off `FAN_COOL` (1.4°/s), Jack-O Bonnie in an open doorway adds `JACKO_HEAT` (1.5°/s). At `HEAT_MAX` (120°) you pass out: counted for Jack-O Bonnie if he's in a doorway, else for "the heat" (`HEATSTROKE`). Thermostat beeps from 100°.
- **Noise** (`noiseUnits`): 1 each for the monitor, each closed door, the fan, the flashlight and winding. `NOISE_FULL` (4) fills the HUD meter (`noiseFrac` 0–1).
- **The maze** (`data.js`): 15 spots in a 5 × 3 grid plus the entrance (`gate`) and the spots outside each door (`lout`, `rout`). `LINKS` makes it a maze, `DIST` is a flood fill. Only 7 have cameras (`ROOMS`, keys 1–7): CAM 1 Entrance, 2 Scarecrow, 3 Corn crib, 4 Crossroads, 5 Pumpkin patch, 6 Hay bales, 7 Tractor. The map shows the blind spots as dashed "?" boxes. The door spots have no camera: turn to that door.
- **Devil Freddy and the schedule:** everyone without `inside: true` comes in through the entrance at `entryTime(level)` with a whistle (`enter`, `sfx.whistle`). CAM 1 shows Devil Freddy holding the board, and the schedule (names, times, "IN THE MAZE") under the feed (`scheduleHtml`).
- **Unlocking:** Night n+1 opens when night n is beaten; the custom night when Night 6 is.

## The characters

Level L = an L/20 chance at each move chance (`moveChance`), unless said otherwise.

| Character | Rules as built | Owner / default |
|---|---|---|
| Jack in the Box (inside) | Box unwinds `boxDrain` (0.6–2.8 %/s); face the back and hold W / Wind (`windHeld`, `WIND_RATE` 35 %/s). Below 30%: a jingle and "WIND!" on the Turn around button. Empty: a tune, then `POP_DELAY` (3 s) and he gets you | Owner; warnings are defaults |
| Grimm Foxy | `GRF_ROUTE` gate → c → d → crib → j → tractor → right door, `GRF_INTERVAL` 6 s chances, the timer runs `GRF_UNSEEN` (2×) as fast while you don't watch his spot (`seeing`). At the door he runs (`sfx.foxyRun`): shut the RIGHT door within reaction + 0.5 s, or he gets you; shut, he bangs and starts over | Owner; the route is a default |
| Plush Babies | Every `plbWait`, one at a random `PLB_SPOTS` spot (doors, windows, back, desk, under the desk) with a giggle from there. Face that way and shine it for `PLB_SHINE` (0.4 s) within `plbTime` (9–6 s) | Owner |
| Jack-O Bonnie | Walks (`stepToward`) to a random door. In that doorway the office heats faster; closing that door sends him (knock) back to the entrance | Owner |
| Vampire Helpy | Every `vhpWait`, on one of `POSTERS` (front ×2, each side, back) with a squeak from there. Click him (the whole poster is `.vhp-hit`) within `vhpTime` (10–5 s) | Owner; the time limit is a default |
| Pumpkin Bonnie (inside) | His pumpkin is on one of `EDGE_CAMS` (2, 3, 5, 7), moving every `PUMPKIN_MOVE` (~30 s, a rustle). It grows `pkbGrow` (0.8–3.4 %/s), shining it on that camera pulls it back `PKB_SHINE` (30 %/s). Faces: calm, awake from 35%, angry with ears from 70% (bone guitar twang every 4 s). 100%: he bursts out, 3 s, death | Owner; the grow meter is a default |
| Dreadbear | Walks to a random door; his timer runs (1 + 2 × noise) times as fast. In the doorway: shut it within reaction + 1 s; shut, he bangs and starts over | Owner |
| Scrap Plushbabies | One arrives at a random open door every `spbEvery` (14–4 s), squeaking louder as the pile grows. `SPB_MAX` (6) at one door gets you. Closing a door with a pile clears it for 3% power | Owner; `SPB_MAX` is a default |
| Drawkill Freddy | Every `dkfWait`, charges on a random side for `dkfCharge` (6–3 s; a rising buzz from that side, he blinks in that window). Then that door must be shut | Owner |
| Catrina Toy Chica | Wanders; each move goes toward the nearer door with a chance of `noiseFrac`, else to a random maze spot. Outside a door (guitar strum; seen in that window) she listens `CTC_LISTEN` (6 s): `CTC_LOUD` (2+) noise units for `CTC_HEAR` (1 s) in a row = death; quiet, she wanders off. Doors don't stop her | Owner; the numbers are defaults |
| Masked Plush Babies (inside) | Two on every camera but CAM 1 (`MASK_SPOTS`), in Freddy / Bonnie / Chica / Foxy masks. Every `mpbWait` one glows red and blinks (a rattle every 2.5 s). Shine it on that camera for `MPB_SHINE` (0.6 s) within `mpbTime` (14–7 s) | Owner |
| Golden Ignited Freddy | Every `gifWait`, at a random window (a low hum from that side). Face it and light it `GIF_SHINE` (0.4 s) within `gifTime` (8–4.5 s) | Owner |
| Purple Grimm Foxy | Comes to a window (one soft step from that side), stays `pgfStay` (12–5.5 s), then lunges at that door. Shut: bang, and `pgfGap` later he's at the OTHER window. Open: death. Only seen through the windows | Owner; the timing is a default |
| Hard Mode Glitchtrap | Every `hgtWait`, the next time the monitor is up, switches it to another camera (his face flashes, glitch sound). Never kills | Owner |
| Glitchtrap Handpuppet | From when he comes in, `ghpFlips` (60–20) more flips up; the HUD and the Camera button count down; then the cameras are locked for the rest of the night (`camsLocked`, `flipUp`), and the monitor shows him and LOCKED. Never kills | Owner; the counts are defaults |
| 8-bit Grimm Foxy | Every `bitWait` (sooner when noisy: the timer runs (1 + noise) times as fast) he runs at the screen from the left (over the office or the camera) for `bitTime` (3.5–2 s). Any flash of the light sends him off | Owner |
| Devil Freddy | No level, never a threat: stands at the entrance on CAM 1 with the schedule | Owner |

**Defaults chosen by Claude** (tell the owner if asked): the night order and levels; the maze layout and which spots have cameras; the keys other than the owner's A / D doors and Shift (← / → look, F light, X fan, W wind, Space cameras); how wide the office is, the pan speed and edge size; the flashlight spots and lighting a whole spot at once; the flashlight lighting the whole camera on the monitor; the noise units; Catrina's listen-and-hear rule; Pumpkin Bonnie's grow meter; Purple Grimm Foxy's timing; the time limits on Helpy, the Plush Babies, Golden Ignited Freddy and the Masked Plush Babies; Grimm Foxy as the power-out killer; every number in `config.js`.

## Challenges

12 in `PRESETS` (`data.js`), with `FLAVOR` text, ranging from about Night 4 to harder than Night 6 (series rule): Back to work, Door duty, Window shopping, Plush pile, Quiet please, Pumpkin patch, Glitched, Fox hunt, Everyone at 10, Night 7, Everyone at 15, All 20 (the maximum, 320 points). The owner will play the custom nights only after the whole series is made. **All 12 went to v2 on 2026-12-31** for the wide office and the aimed flashlight (both take a little longer).

## Balance test (2026-12-30, a bot in the browser pane, not in the repo)

A bot that reacts after 0.8 s, one action every 0.25 s, and knows where everyone is (so it never has to search, which is the hard part for a person): shuts doors on whoever is at one, lights / clicks whatever appears, keeps quiet when Catrina is outside a door, winds below 35%, shines the pumpkin above 60%, runs the fan above 95°. The first run was too easy at the top (All 20 4/6), so the level-20 end of most waits and timers was tightened (low levels barely changed). After: Nights 1–4 8/8 (power left ~91%, 89%, 75%, 66%), Night 5 7/8, Night 6 8/8 (~63%); the themed challenges 5/6 or 6/6; Everyone at 10 5/6, Night 7 4/6, Everyone at 15 4/6, All 20 0/6 (Masked Plush Babies once the cameras lock, Catrina, Pumpkin Bonnie). A bot reacting after 1.6 s did as well on the nights. It used only 7–12 of Handpuppet's ~50 flips on Nights 5–6; **a person flips much more, so watch whether the cameras lock on Nights 5–6**.

**After the wide office (2026-12-31):** the bot now has to pan (holding an arrow key between decisions) and aim the light at each spot. Results barely moved: Nights 1–6 8/8 (power ~92%, 89%, 75%, 65%, 66%, 60%), the themed challenges 6/6, Everyone at 10 5/6, Night 7 4/6, Everyone at 15 5/6, All 20 0/6. No numbers were changed.

**Not tested yet:** a person playing it, the sounds heard by a person, phone layout, the live deploy.

## How the code is organized

The same split as the other expanded games: `index.html` (a page **fragment**), `style.css`, and classic scripts in `js/` sharing the global scope (so **names must be unique across files**): `helpers.js`, `config.js`, `data.js`, `sound.js`, `art.js`, `game.js`, `render.js`, `screens.js`, `input.js`, `main.js`. `window.asciiCornMaze` is a test hook (`.state`, `.speed`).

### Gotchas

- **Art is ASCII only.** A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space. `art()` drops the first line (the drawings start on a new line), so a one-line drawing is written as a plain array like `['(o.o)']`.
- Things redrawn often (Vampire Helpy's poster) react on **pointerdown**, not click.
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`, so double-clicking `index.html` works.
- The loop only runs during a night; don't add timers that run outside one.
- Camera static and Glitchtrap's face use `performance.now()`; fast test loops must clear `G.staticUntil`.
- Editing `deploy.yml`: use the Edit tool, not awk/sed (they mangled its `\n` and `\"` before).

## Testing

- No Node.js on the Windows computer: a PowerShell `HttpListener` script (`serve.ps1` in the session scratchpad) served the folder at `http://127.0.0.1:8770/`. Drive the game from the page: `G.introUntil = 0`, `update(0.05)`, `renderGame(performance.now())`. The browser pane's screenshots timed out, so screenshots were taken with headless Edge (`msedge --headless=new --screenshot=... --window-size=1000,1150 --virtual-time-budget=2500`) of temporary test pages.
- **Tested on 2026-12-30** (scripted): 41 checks, every character's appear / counter / death; heat pass-out; power-out; Handpuppet locking; 54 random-input nights over every night and challenge with no errors; text dumps of all four views and all seven cameras with everyone drawn; screenshots of the title, front, left wall and a camera.
- **Tested on 2026-12-31** (the wide office): A / D doors, Shift turning (and lowering the monitor), ← / → panning and stopping on release, the mouse at the edge panning, a Plush Baby at each of the 7 spots ignoring a light aimed elsewhere and leaving when aimed at, Golden Ignited Freddy at both windows, winding and doors while turned around, the power-out turning you round; 54 random-input nights (with random panning and aiming) with no errors; screenshots looking all the way left with the light on the window, and halfway between the left door and the desk.

## Publishing

- **Private Artifact:** publish `index.html` with `files` for `style.css` and the 10 scripts, each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url` (without it, a new separate link is made).
- **Public site:** `.github/workflows/deploy.yml` builds it with `tools/build.js` and copies it to `dist/ascii-fnaf-corn-maze`.
