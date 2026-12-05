# Frednomalies: Sit & Survive: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**Frednomalies: Sit & Survive** (the owner's name, "Frednomalies sit & survive") is the second version of [Freddnomalees](../freddnomalees/CLAUDE.md), requested 2026-12-03: "just sit and survive without the freeroam, have a few characters be different and rework most characters alongside the addition of the anomalee versions being tied to the standard version but able to move and exist mostly on their own". It lives in the `frednomalies-sit-survive/` folder of the BBCN repository (https://github.com/imginova/bbcn, public) and shares no code with the other games; its drawings and sounds started as copies from the walking version.

- **The owner says this is the version they care about MORE going forward.** Put new effort here first.
- **Owner:** the `imginova` GitHub account (Jake Harris's child). They're new to programming, so explain changes in plain language and avoid jargon.
- **Private Artifact link:** https://claude.ai/artifact/36YkhxbVztyeuqD3YMSeGf (only the owner and people they share it with can open it).
- **Public site:** https://imginova.github.io/bbcn/frednomalies-sit-survive/ (redeployed when a pull request is merged into `main`).

## Fan game rules (keep these)

- **It stays free.** No price, ads or donations.
- **It must say it's an unofficial fan game.** The title screen says "Not affiliated with Scott Cawthon or Five Nights at Freddy's". Don't remove that.
- **Nothing is copied from the real games.** Drawings and sounds are original.
- **No strobe or flashing** on the jumpscare (it only shakes) or anywhere else.

## Working agreements with the owner

- **The owner makes the cast.** Never invent characters. They send guidelines per character; anything they leave out gets a suggested default that's checked with them.
- **The custom night's exclusive characters come from the owner, with mechanics they came up with, only after the days are done** ("I won't give the custom night exclusives until after the rest of the game"). Never invent exclusives. Its challenges should be "at a difficulty slightly above the main game".
- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits.
- **Land changes with a pull request** into `main` (merging deploys the site).
- **Never wipe saved progress.** The only saved keys are `cleared` (days finished, a list that only grows), `muted` and `keys` (the player's keybinds), with the prefix `frednomalies-sit:`. Never remove or shrink anything saved.
- **After every change, republish the private Artifact link.**
- **Plain names**, not made-up ones (owner: "don't make up weird names for things"). The anomaly names are the owner's own words: Clone, Phantom, Move, Disappear, Dissect, Consume.
- **Keep the split by job and the beginner-friendly comments.**

## The game as it stands (Monday built, 2026-12-03)

You sit in the office all day (9 AM to 5 PM, 25 s per hour, 3 min 20 s; it was 6 PM until 2026-12-04, changed on request: "have the go from 9 to 5 instead of 6"). The office has a **left door** (onto the West Hall) and a **right door** (onto the East Hall). Six cameras: CAM 1 Show Stage, 2 Dining Area, 3 Party Room (those three have customers), 4 Backstage, 5 West Hall, 6 East Hall.

| Tool | Keys | Cost |
|---|---|---|
| Doors | `A` / `D` | `DOOR_DRAIN` 0.5%/s each (was 0.9) |
| Doorway shock | `Q` / `E` | `SHOCK_COST` 1% (it was 6%, then free, then 1% on request 2026-12-04) |
| Goggles (heat view of the office; puts the monitor down) | `G` | own battery: `GOGGLE_DRAIN` 7%/s, `GOGGLE_CHARGE` 4%/s while off |
| Cameras | `Space`, `1`–`6` | `MONITOR_DRAIN` 0.1%/s while up (it was 0.15, then free, then 0.1 on request 2026-12-04: "the cameras and infrared use some power") |
| Infrared camera setting | `I` | `INFRARED_DRAIN` 0.15%/s more (it was 0.35, then free) |
| PA: clear the area (customers leave the room on the camera for `PA_CLEAR_TIME` 10 s) | `X` | free (it was 8%; the owner wants "no power drain for evacuation") |
| Report | `R`, then `Tab` switches ANOMALY / MAJOR, `1`–`6` pick | |

**Keybinds** (on request, 2026-12-04: "add the ability to change keybinds"): the keys above are the defaults. The **Controls** button at the top opens a screen (`#keysPanel`, `renderKeysPanel` in `screens.js`) where you click an action and press its new key; picking a key another action has swaps the two. They're saved as `keys` (action -> `e.code`); `loadKeys` in `input.js` lays a saved set over the defaults, ignoring anything broken. Escape, Enter and the number keys can't be picked (they always close/pause, start a day, and pick cameras or report choices). Every `<kbd data-key="...">` on the page and every message that names a key shows the chosen key (`keyName`, `renderKeyLabels`). The old extra keys (S for the cameras, the arrow keys for the doors) went away with this: each action has one key.

At 0% power the doors open and nothing but the goggles works until 5 PM (`powerOut`).

### Normal anomalies (the owner's guidelines)

| Character | Anomalies (signature in bold) |
|---|---|
| Freddy | Clone, **Phantom**, Move |
| Bonnie | Disappear, **Dissect**, Move |
| Chica | Clone, Disappear, **Consume** |

- **Phantom:** only shows on the infrared setting; Phantom can only be reported with it on (refused with no strike otherwise).
- **Dissect:** Bonnie falls into 3 pieces (head, body, legs; `PIECES` in `art.js`) in 3 different rooms. A piece is found once you've seen its camera. Reporting before all 3 are found is a **strike** (owner's rule) and the anomaly stays. It can be reported from the stage or any piece's room. The Dissect button shows "Pieces found: n of 3".
- **Consume:** Chica sits at the dining tables eating the kids' pizza; the plates empty one by one. It "gets attention quicker": its time is `CONSUME_SPEED` (0.6) of the usual.
- Each stays SUBTLE for `stage1`, then OBVIOUS (red eyes, static, a hum) for `stage2`, then a customer notices: a **strike** (my default; in the walking version that was FIRED). A wrong report is a strike. `STRIKES_MAX` 3.

### The anomalees (major anomalies, the owner's guidelines)

An anomalee and its normal animatronic **exist at the same time** (owner's answer): the anomalee comes out Backstage and moves on its own while the normal one stays on the stage and can still have normal anomalies. One that's after the customers is reported on the **MAJOR** tab by picking who; one that's after you is never reported ("unless it's hurting the guests don't bother, just deal with it yourself because it isn't hurting business"). This replaced the first "Clone" report idea once clone became a normal anomaly. Rules per character are `MAJOR` in `data.js`.

- **Freddy** (goes after both, a coin flip each time):
  - *Customers:* roams the Dining Area and Party Room. Report him on the MAJOR tab (`flagged`), then use the PA on his room to clear the area: he goes back in.
  - *You:* only visible with the goggles on (`unseen`: not on cameras, not in the doorway without goggles). He rattles as he moves (Backstage → Party Room → East Hall → right doorway) and keeps rattling in the doorway. Shut the right door and he leaves. Sounds are captioned under the view for playing muted.
- **Bonnie** (only after you, can't be reported): **either door** (on request, 2026-12-04: "have bonnie be able to go to either door"), picked at random each time he comes out (`MAJOR.bon.routes`, stored as `m.door` / `m.route`): Backstage → West Hall → the left doorway, or Backstage → East Hall → the right doorway (visible). Shut the door within `window` (4.5 s) or he gets you. Shutting it makes him **cut the cameras** (`G.camsCut`, every camera shows NO SIGNAL) and **phase through the shut door** (owner's answer): two stages of `phase` (2.5 s) each, visible only in the goggles (behind the bars, then half through), then he's through and you have `shockWindow` (3 s) to **shock that doorway**. Shocking too early does nothing but cost power. Opening the door while he's phasing lets him straight through. Once he's through he's still only visible in the goggles (my default, so the goggles stay needed).
- **Chica** (only after the customers): roams the Dining Area and Party Room. Too strong to report until you've looked at her on the infrared camera for `WEAKEN_TIME` (2.5 s; a WEAKENING bar shows), then report her on the MAJOR tab. This works Backstage too, before she reaches the customers (fixed 2026-12-04 after the owner found the infrared did nothing when she first showed up), and any anomalee that's after the customers can be reported Backstage.
- A guest anomalee's clock (`hurt`, OBVIOUS from `warn`) only runs while its room has customers, so the PA also buys time. When it runs out someone gets hurt: FIRED.

### Defaults I picked (not from the owner; check with them)

Two doors (Bonnie left, Freddy right); strikes instead of FIRED for a normal anomaly left too long; the PA pausing a guest anomalee's clock; Bonnie only visible in the goggles even once through; one anomalee out at a time on Monday (`majorMax` 1); every number in `config.js` and `MAJOR`.

### Days and the custom night

`DAYS` has five days (Monday to Friday); only Monday is `built`. The others show "coming soon" until the owner sends their cast. The title also shows a **Custom Night** tile ("coming soon", opens after the last day) waiting for the owner's exclusives. **Saturday was removed** on request (2026-12-04: "remove saturday because I have a plan"): ask the owner about their plan before adding anything in its place. Monday was made easier on request (2026-12-04, "just make day one easier"): the first anomaly at 20 s (was 10), 24–34 s between them (was 16–26), only one out at a time (was 2), 45 s SUBTLE + 35 s OBVIOUS before a strike (was 35 + 25), and the first anomalee at 60 s, then 40–55 s apart (was 35, then 22–34). The anomalees' own timings in `MAJOR` didn't change.

**AI levels** (on request, 2026-12-04: "add ai level that will be increased every night to make it harder"; the owner picked: it affects anomalies and anomalees, one level per character, and Days 2–5 stay locked). Each day has `ai: { fre, bon, chi }` (0–20). `aiSpeed(level)` in `config.js` is `1 + (level − 1) × AI_STEP` (0.05): AI 1 plays exactly like the numbers in `DAYS`/`MAJOR`, AI 20 is 1.95× as fast. It divides: a character's anomaly SUBTLE/OBVIOUS times (`anomTimes`), the gaps between new anomalies and anomalees (by the average of the cast's speeds, `aiAverage`), and an anomalee's walking (`step`, `arrive`, `wander`) and its `hurt`/`warn` clock (stored as `m.speed`). The door `window`, `phase` and `shockWindow` don't change, because they're about reaction time. **AI 0 switches a character off** for the day (no anomalies, no anomalee). The shift notes show each one's AI. Levels (Freddy/Bonnie/Chica): Monday 3/3/3 and Tuesday 5/5/4 (the owner's, 2026-12-04: "have day one at 3 and day 2 at 5 and 4"; Monday at 3 plays 10% faster than the eased Monday numbers above), then my first guesses Wednesday 7/7/6, Thursday 10/10/9, Friday 13/14/13. Days 2–5 have only `name` and `ai` until the owner sends their cast.

## How the code is organized

Same layout as the walking version: `index.html` (a page fragment, no doctype), `style.css`, and plain classic scripts in `js/` sharing the global scope (load order matters, names must be unique): `helpers.js`, `config.js`, `data.js`, `sound.js`, `art.js`, `game.js`, `render.js`, `screens.js`, `input.js`, `main.js`. `tools/build.js` makes `dist/` for the website. The test hook is `window.frednomalies` (`state`, `speed`).

## Publishing

Publish with the Artifact tool: `file_path` `index.html`, `root` this folder, and `files` mapping `style.css` and every `js/*.js` to itself. From a new session, first read https://claude.ai/artifact/36YkhxbVztyeuqD3YMSeGf, then publish with that `url`.

## Testing (2026-12-03)

Tested in the Claude desktop app's browser pane (served by a small local server), driving `update(dt)` directly with `frednomalies.speed = 0`: every script parses alone and together; every camera draws with each anomaly; Phantom refused without infrared and fixed with it; Dissect a strike with 1 of 3 pieces found and fixed with all 3; wrong-room reports are strikes; Consume noticed at 36 s (0.6 of 60); Bonnie's whole run (doorway, door shut, cameras cut, phasing in the goggles, early shock refused, shock once through, cameras back); Freddy after you (hidden on camera and without goggles, visible in goggles, rattling, leaving when the right door shuts); Freddy after customers (report, no wandering once reported, PA sends him back); Chica (refused until weakened on infrared, then reported); Bonnie can't be reported; a wrong MAJOR pick is a strike; Chica hurting a customer fires you; power-out; the 5 PM win saving `cleared`; 30 random-input shifts with no errors; phone width with no sideways scrolling.

**Not verified:** the sounds by ear, and the balance with a real player.
