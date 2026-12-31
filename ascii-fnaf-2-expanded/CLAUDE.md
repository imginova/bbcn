# ASCII FNAF 2: Expanded: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**ASCII FNAF 2: Expanded** is a free, browser-based **FNAF fan game** in ASCII art: the second game's pizzeria with 18 characters, **six story nights** (characters join a few at a time) and a **custom night**. It's the second of the owner's expanded series, after [ASCII FNAF 1: Expanded](../ascii-fnaf-1-expanded/), and was made on 2026-12-30 in the `ascii-fnaf-2-expanded/` folder of the BBCN repository (https://github.com/imginova/bbcn, public), on the branch `add-fnaf2-expanded`, by copying FNAF 1: Expanded's code (screens, nights, challenges, small font from Line 2) and rewriting the rules, art, sounds and look. Its mouse-aimed flashlight comes from ASCII FNAF: Line 1.

- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain in plain language.
- **Private Artifact link:** https://claude.ai/artifact/4Q8SuHEQhFVtf8rauy3kzy (only the owner and people they share it with can open it; see "Publishing" below).
- **Public site:** https://imginova.github.io/bbcn/ascii-fnaf-2-expanded/ once merged into `main` (`.github/workflows/deploy.yml` checks and builds it).
- **Its own saves:** prefix `asciifnaf2x:` (`store` in `helpers.js`): `levels`, `nightsBeaten`, `best`, `cleared` (challenge ✓s as "Name v1"), `kills`, `muted`. Never mix with the other games' prefixes.

## Fan game rules (keep these)

- It stays free. It says it's an unofficial fan game ("Not affiliated with Scott Cawthon or Five Nights at Freddy's") on the title and the top bar.
- Nothing is copied from the real games: the drawings, sounds and tunes are all original. The character names are used on purpose.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email in files or commits. Land changes with a pull request into `main` (`gh` isn't installed on the Windows computer: push the branch and give the owner the compare link, or use the app's button if it targets the right branch).
- **A harder or reworked challenge loses its ✓:** raise that challenge's `v` in `PRESETS`, only for the challenges the change affects.
- **Never wipe saved progress.** The only saved ✓s the game may drop are older versions of a challenge whose `v` went up (`outdated` in `game.js`). `nightsBeaten` only ever goes up. Everything else in `store` stays.
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.
- **Defaults chosen by Claude are flagged** (below), so the owner can change them.

## The owner's design (2026-12-30)

**Mechanics:** flashlight (no flashlight stalling), Freddy mask, Bonnie mask ("ik the two masks idea is a little flawed but it is my only idea to make the characters more unique"), camera. The roster and each character's rule are the owner's (see the table). **Answers to Claude's questions:** Claude makes up the night order; Withered Freddy and Chica can **only be stopped by the audio lure** (reaching the office is death); BB and JJ take things **"for a while"** (`STEAL_TIME`); the flashlight has a **battery that drains**. The series rules from FNAF 1: Expanded carry over: small font, plain camera numbers, challenges from about Night 4 to harder than Night 6.

**Night order (Claude's, on request):** Night 1 Toy Freddy, Toy Bonnie, the Puppet (masks, music box). Night 2 + Toy Chica, BB, Withered Freddy (vent lights, audio lure). Night 3 + Mangle, Withered Foxy, Withered Chica, Golden Toy Freddy. Night 4 + Endo-02, JJ, Withered Bonnie, Shadow Freddy (vent cover, aiming the flashlight). Night 5 + Mini Music Man, Shadow BB, Withered Golden Freddy, RWQFSFASXC. Night 6 everyone. The night card shows a one-line tip for each new character (`TIPS` in `data.js`).

**Night 3 eased (2026-12-31, on request):** the owner got stuck on Night 3 (they didn't say who kept getting them). It had raised Night 2's six by two levels and added the four new ones at 4; now Night 2's six go up by one (Toy Freddy and Toy Bonnie 7, the Puppet 6, Toy Chica, BB and Withered Freddy 5) and the new ones start low (Withered Foxy 3; Mangle, Withered Chica and Golden Toy Freddy 2). Nights 4–6 and the challenges weren't changed, so the step from Night 3 to Night 4 is bigger now: ease Night 4 too if the owner gets stuck there.

## How a night works

- **Clock:** 12 AM to 6 AM, `HOUR_SECONDS` (30) per hour; a night card first (the clock waits).
- **No doors, no power.** The flashlight's battery (`BATTERY_DRAIN` 1.2%/s) drains while any light is on: the hallway light (hold F or the button), a vent light (hold A / D or the buttons), or the flashlight at the pointer (hold the right mouse button or G; `aim`, `beamOn`, from Line 1). Lights don't work with a mask on, the camera up, an empty battery, or while BB has the flashlight (`lightsWork`).
- **Masks:** W Freddy mask, S Bonnie mask (switching swaps). Not with the camera up; the camera can't go up with one on. A mask covers the view except two eye holes, tinted brown or blue (`#maskView`). On the cameras W winds the music box instead.
- **Vent cover:** Q / E slides it over the left / right vent (one at a time). **Audio lure:** L or the button on any camera with a room.
- **Office** (`officeGrid` in `art.js`): a dark hallway in the middle (`HALL_BOX`; in the dark you only see eyes, `drawHallway`), the two vent openings as their own pictures on each side (`ventPicture`), the desk with the space under it (`DESK_SPOT`, BB and JJ), and spots for Shadow Freddy, Withered Bonnie, the golden ones and Mangle on the ceiling.
- **Cameras** (`ROOMS`, numbered like FNAF 2): 1–4 party rooms, 5 / 6 the left / right vent (maps of `VENT_STEPS` sections, `ventGrid`), 7 main hall, 8 parts & service, 9 show stage, 10 game area, 11 prize corner, 12 kid's cove. Keys 1–9, 0, -, =. The rooms join up in `LINKS` (with the hallway `hall` and `office`); `DIST` is a flood fill.

## The characters

Level L = an L/20 chance at each move chance (`moveChance`), unless said otherwise. Story-night levels are in `NIGHTS`.

| Character | Rules as built | Owner / default |
|---|---|---|
| Toy Freddy / Toy Bonnie | Leave the stage (CAM 9) and turn up in the hallway after `toyWait` (one at a time, `G.hallToy`). Freddy mask for Toy Freddy, Bonnie mask for Toy Bonnie, the wrong one does nothing, held `MASK_HOLD` (1.5 s) within `reactWindow + 2` | Owner; needing a light to see which is a default |
| The Puppet | Music box on CAM 11; hold Wind (`WIND_RATE` 40%/s). Drains `boxDrain` (0.6%/s at 1 to 2.4%/s at 20: "more lenient", owner). Empty: `PUPPET_DELAY` 5 s | Owner; numbers default |
| Toy Chica | Crawls into a vent, `VENT_STEPS` (4) sections. At the opening: light that vent at least once (`V.lit`) AND wear Freddy (left) / Bonnie (right) mask for `MASK_HOLD`, within `reactWindow + 2.5`. Her own sounds, all from her side (on request, sounds chosen by Claude): a squeaky crawl instead of the shared clank (`sfx.tchMove`, passed to `crawl`), a "ding-ding-DING" at the opening (`tchArrive`), a soft chirp every `TC_CHIRP` (1.5) s while she waits there (`tchWait`), and a falling chirp as she leaves (`tchLeave`) | Owner |
| Balloon Boy | Under the desk with a "hello": either mask for `BB_HOLD` (1.5 s) within `deskWindow` (reaction + 2 s), or he takes the flashlight for `STEAL_TIME` (12 s) | Owner ("for a while") |
| Withered Freddy / Chica | Walk from Parts & Service toward the office, always to a closer room (`WFREDDY_INTERVAL` 9 s slow, `WCHICA_INTERVAL` 4 s fast). In the hallway they show in the light. Reaching the office: death. The audio lure (`playLure`) pulls each one in that room or next to it (the hallway counts) into that room and holds them `LURE_HOLD` (Freddy 6 s, Chica 18 s) | Owner |
| Mangle | Crawls into a vent (never switches). At the opening: light that vent `MANGLE_FLASH` (1 s) in a row and they get in (hanging from the ceiling, radio, `mangleKill` 70–110 s at 1, 35–60 s at 20, unless 6 AM comes). Left alone: they leave after `mangleStay` with a clatter (`sfx.mangleLeave`) | Owner |
| Withered Foxy | Appears at the far end of the hallway, a stage closer every `foxyStep`; `FOXY_PUSH` (0.6 s) of hallway light pushes him back a stage (out of stage 1: gone). Past stage 3: death | Owner |
| Golden Toy Freddy | On taking a mask OFF, `gtfChance` (level/20 × 0.35), never twice in a row. Camera up within `goldenWindow` | Owner; chance default |
| Endo-02 | Always in the vents; at the far end may switch vents (`ENDO_SWITCH`). At an opening: the vent cover over it within `reactWindow + 1` (already covered = bonk at once), then back to a far end | Owner |
| JJ | Under the desk (only her eyes show until lit): the flashlight under the desk (`deskLit`) for `JJ_SHINE` (0.8 s) within `deskWindow`, or she takes both masks for `STEAL_TIME` | Owner ("for a while") |
| Withered Bonnie | In the office for `WB_STAY` (4 s). Putting on a mask while he's there: he takes it for the rest of the night (`G.maskTaken`) | Owner |
| Shadow Freddy | At one of `SHADOW_SPOTS`: the flashlight on him for `SFR_SHINE` (0.8 s) within `sfrTime` (10 s at 1 to 6 s at 20) | Owner |
| Mini Music Man | After `mmmWait`, while you're on a camera (not 5, 6, 7 or 11), he starts following (peeks in at every camera's corner). While following, switching to CAM 5, 6 or 7 (the owner's "doorway cam") is death; CAM 11 sends him back (`followCheck`) | Owner; CAM 7 as the doorway cam is a default |
| Shadow BB | Leaves one of `SBB_THINGS` (a party hat, an endoskeleton head, a vent door) in a room; click it on its camera (`.sbb-hit`) within `sbbTime` (30 s at 1 to 14 s at 20). A faint giggle when it appears | Owner |
| Withered Golden Freddy | On flipping the camera DOWN, `wgfChance` (level/20 × 0.35), never twice in a row, and never while Withered Bonnie is there. Either mask for `WGF_HOLD` (0.5 s) within `goldenWindow` | Owner; the Withered Bonnie rule is a default |
| RWQFSFASXC | **Shadow Bonnie's official name** (the owner pointed this out on 2026-12-30: he was first drawn as a random glitch). Drawn as Shadow Bonnie: a black Toy Bonnie shape outlined in white, small white eyes, a white toothy grin; he stands by the office's left wall while his name is up (`RWQ_SPOT`). Type R-W-Q-F-S-F-A-S-X-C within `rwqTime` (9 s at 1 to 5.5 s at 20); a wrong letter starts over. While he's here, every letter key but P and M types | Owner |

**Defaults chosen by Claude** (tell the owner if asked): the night order and levels; needing a light to tell the toys apart; the vent cover only matters for Endo-02 (Toy Chica and Mangle ignore it); vents have 4 sections; Withered Freddy and Chica walk in through the hallway; Withered Golden Freddy never comes while Withered Bonnie is there; CAM 7 is the "doorway cam"; every number in `config.js`.

## Challenges

12 in `PRESETS` with `FLAVOR`: Back to work, Toy box, Out of order, Ventilation, Under the desk, Golden hour, Mask swap, Shadows, Everyone at 10, Night 7, Everyone at 15, All 20 (the maximum, 360 points).

## Balance test (2026-12-30, a bot in the browser pane, not in the repo)

A bot that reacts after 0.8 s, one action every 0.2 s: lights the hallway for the toys and Foxy, picks the right mask, lights Toy Chica's vent then masks, never lights Mangle's vent, covers Endo-02, masks for BB, shines JJ and Shadow Freddy, goes to CAM 11 for Mini Music Man, lures the withered ones from the room behind them once they're 2 moves away, finds Shadow BB's thing 4 s late, types RWQ's name at 0.15 s a letter, winds below 55%. It knows where everyone is. The first version was far too hard from Night 4 (2/8, 0/8, 1/8); fixes: `MASK_HOLD` 2 → 1.5, `WB_STAY` 6 → 4, `sfrTime` 8–4.5 → 10–6, toys + 1 s and Toy Chica + 1 s more time, golden chances 0.5 → 0.35, Withered Golden Freddy not during Withered Bonnie, `STEAL_TIME` 20 → 12 and `deskWindow` + 1 s (BB stealing the light made JJ unstoppable, then JJ's stolen masks made everything else unstoppable). After: Nights 1–3 8/8, Night 4 7/8, Night 5 5/8, Night 6 7/8; Back to work, Toy box, Out of order, Ventilation, Shadows 8/8, Mask swap 7/8, Under the desk and Golden hour 6/8, Night 7 6/8, Everyone at 10 3/8, Everyone at 15 1/8, All 20 0/8. The bot ends nights with ~80–90% battery (it only lights what it must; a person will use more).

**Not tested yet:** a person playing it, the sounds heard by a person, phone layout, the live deploy.

## How the code is organized

The same split as FNAF 1: Expanded: `index.html` (a page **fragment**), `style.css`, and classic scripts in `js/` sharing the global scope (so **names must be unique across files**). `window.asciiFnaf2x` is a test hook (`.state`, `.speed`).

### Gotchas

- **Art is ASCII only.** A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space.
- Camera static uses real time (`performance.now()`): a test that runs `update()` in a fast loop must clear `G.staticUntil`, or watching a camera (winding) never counts.
- Things redrawn often (Shadow BB's thing) react on **pointerdown**, not click.
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`.
- The loop only runs during a night; don't add timers that run outside one.
- When adding a syntax-check step to `deploy.yml` with awk, its `\n` and `\"` get mangled: copy the line with the editor.

## Testing

- No Node.js on the Windows computer: `serve.ps1` (session scratchpad) served the folder at `http://127.0.0.1:8769/index.html`. Drive the game from the page: `G.introUntil = 0`, `update(0.05)`, `renderGame(performance.now())`.
- **Tested on 2026-12-30** (scripted): every character's appear / counter / death or theft (34 checks); 54 random-input nights over every night and challenge with no errors; the office, vents, cameras, vent maps, night card and mask drawn.

## Publishing

- **Private Artifact:** publish `index.html` with `files` for `style.css` and the 10 scripts, each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url`.
- **Public site:** `.github/workflows/deploy.yml` builds it with `tools/build.js` and copies it to `dist/ascii-fnaf-2-expanded`.
