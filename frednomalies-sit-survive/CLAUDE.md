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
- **Plain names**, not made-up ones (owner: "don't make up weird names for things"). The anomaly names are the owner's own words: Clone, Phantom, Move, Disappear, Dissect, Consume, Dash, Power Drain.
- **Keep the split by job and the beginner-friendly comments.**

## The game as it stands (Monday and Tuesday built, 2026-12-04)

You sit in the office all day (9 AM to 5 PM, 25 s per hour, 3 min 20 s; it was 6 PM until 2026-12-04, changed on request: "have the go from 9 to 5 instead of 6"). The office has a **left door** (onto the West Hall) and a **right door** (onto the East Hall). Six cameras: CAM 1 Show Stage, 2 Dining Area, 3 Party Room (those three have customers), 4 Backstage, 5 West Hall, 6 East Hall, and from Tuesday **CAM 7 Pirate's Cove** (Foxy's and BB's home; `opens: 2` in `ROOMS`, so `camRooms()` leaves it out on Monday).

| Tool | Keys | Cost |
|---|---|---|
| Doors | `A` / `D` | `DOOR_DRAIN` 0.5%/s each (was 0.9) |
| Doorway shock | `Q` / `E` | `SHOCK_COST` 1% (it was 6%, then free, then 1% on request 2026-12-04) |
| Goggles (heat view of the office; puts the monitor down) | `G` | own battery: `GOGGLE_DRAIN` 7%/s, `GOGGLE_CHARGE` 4%/s while off |
| Cameras | `Space`, `1`–`6` (`7` from Tuesday) | `MONITOR_DRAIN` 0.1%/s while up (it was 0.15, then free, then 0.1 on request 2026-12-04: "the cameras and infrared use some power") |
| Infrared camera setting | `I` | `INFRARED_DRAIN` 0.15%/s more (it was 0.35, then free) |
| PA: clear the area (customers leave the room on the camera for `PA_CLEAR_TIME` 10 s) | `X` | free (it was 8%; the owner wants "no power drain for evacuation") |
| Report | `R`, then `Tab` switches ANOMALY / MAJOR, number keys pick (6 on Monday, 8 on Tuesday) | |

**Keybinds** (on request, 2026-12-04: "add the ability to change keybinds"): the keys above are the defaults. The **Controls** button at the top opens a screen (`#keysPanel`, `renderKeysPanel` in `screens.js`) where you click an action and press its new key; picking a key another action has swaps the two. They're saved as `keys` (action -> `e.code`); `loadKeys` in `input.js` lays a saved set over the defaults, ignoring anything broken. Escape, Enter and the number keys can't be picked (they always close/pause, start a day, and pick cameras or report choices). Every `<kbd data-key="...">` on the page and every message that names a key shows the chosen key (`keyName`, `renderKeyLabels`). The old extra keys (S for the cameras, the arrow keys for the doors) went away with this: each action has one key.

At 0% power the doors open and nothing but the goggles works until 5 PM (`powerOut`).

### Normal anomalies (the owner's guidelines)

| Character | Anomalies (signature in bold) |
|---|---|
| Freddy | Clone, **Phantom**, Move |
| Bonnie | Disappear, **Dissect**, Move |
| Chica | Clone, Disappear, **Consume** |
| Foxy (from Tuesday) | Disappear, Move, **Dash** |
| BB (from Tuesday) | Clone, **Power Drain**, Move |

- **Phantom:** only shows on the infrared setting; Phantom can only be reported with it on (refused with no strike otherwise).
- **Dissect:** Bonnie falls into 3 pieces (head, body, legs; `PIECES` in `art.js`) in 3 different rooms. A piece is found once you've seen its camera. Reporting before all 3 are found is a **strike** (owner's rule) and the anomaly stays. It can be reported from the stage or any piece's room. The Dissect button shows "Pieces found: n of 3".
- **Consume:** Chica sits at the dining tables eating the kids' pizza; the plates empty one by one. It "gets attention quicker": its time is `CONSUME_SPEED` (0.6) of the usual.
- **Dash** (owner: "runs up and down halls making it harder to catch but there isn't a penalty for wrong guessing dash"): Foxy leaves the cove and switches between the West and East Hall every `DASH_SWITCH` (2.5 s). Report it on the hall he's on right now. Reporting Dash on the wrong camera while he IS dashing is refused with no strike (`noMiss` in `KINDS`); reporting Dash when nobody is dashing is a strike like any wrong report (my default).
- **Power Drain** (my defaults for how it looks and works): BB stays in his spot in the cove with a cord plugged into the wall (`drawCord`), and the office loses `BB_DRAIN` (0.2%/s) more power until it's reported from the cove.
- The report panel's ANOMALY tab only shows the kinds today's cast can have (`G.kinds`, built by `startDay`), and the number keys pick them in that order (8 on Tuesday).
- Each stays SUBTLE for `stage1`, then OBVIOUS (red eyes, static, a hum) for `stage2`, then a customer notices: a **strike** (my default; in the walking version that was FIRED). A wrong report is a strike. `STRIKES_MAX` 3.

### The anomalees (major anomalies, the owner's guidelines)

An anomalee and its normal animatronic **exist at the same time** (owner's answer): the anomalee comes out Backstage and moves on its own while the normal one stays on the stage and can still have normal anomalies. One that's after the customers is reported on the **MAJOR** tab by picking who; one that's after you is never reported ("unless it's hurting the guests don't bother, just deal with it yourself because it isn't hurting business"). This replaced the first "Clone" report idea once clone became a normal anomaly. Rules per character are `MAJOR` in `data.js`.

- **Freddy** (goes after both, a coin flip each time):
  - *Customers:* roams the Dining Area and Party Room. Report him on the MAJOR tab (`flagged`), then use the PA on his room to clear the area: he goes back in.
  - *You:* only visible with the goggles on (`unseen`: not on cameras, not in the doorway without goggles). He rattles as he moves (Backstage → Party Room → East Hall → right doorway) and keeps rattling in the doorway. Shut the right door and he leaves. Sounds are captioned under the view for playing muted.
- **Bonnie** (only after you, can't be reported): **either door** (on request, 2026-12-04: "have bonnie be able to go to either door"), picked at random each time he comes out (`MAJOR.bon.routes`, stored as `m.door` / `m.route`): Backstage → West Hall → the left doorway, or Backstage → East Hall → the right doorway (visible). Shut the door within `window` (4.5 s) or he gets you. Shutting it makes him **cut the cameras** (`G.camsCut`, every camera shows NO SIGNAL) and **phase through the shut door** (owner's answer): two stages of `phase` (2.5 s) each, visible only in the goggles (behind the bars, then half through), then he's through and you have `shockWindow` (3 s) to **shock that doorway**. Shocking too early does nothing but cost power. Opening the door while he's phasing lets him straight through. Once he's through he's still only visible in the goggles (my default, so the goggles stay needed).
- **Chica** (only after the customers): roams the Dining Area and Party Room. Too strong to report until you've looked at her on the infrared camera for `WEAKEN_TIME` (2.5 s; a WEAKENING bar shows), then report her on the MAJOR tab. This works Backstage too, before she reaches the customers (fixed 2026-12-04 after the owner found the infrared did nothing when she first showed up), and any anomalee that's after the customers can be reported Backstage.
- **Foxy** (from Tuesday, only after you; owner: "will charge from the pirate's cove if not looked at enough", "is the most tied to the standard version and can be seen at most times by turning on inferred", "the charge will take some power and you have to close either door when he gets there"). `style: 'charge'`, `always: true`: he's in the cove **all day from the start** (made in `newShift` by `newCharger`, not counted in `majorMax`), at the cove's spot 2 by the left curtain, behind the normal Foxy. **Only the infrared setting shows him** (`irOnly`, `showsOnCam`): eyes, then all of him, then glaring, plus a `FOXY [####  ]` bar. His `charge` goes 0 → 1 in `FOX_CHARGE` (90 s; it was 35, made "way more lenient" on request 2026-12-06) unwatched (faster with AI); **only looking at the cove on infrared** stops it filling, but doesn't empty it (on request 2026-12-06: "make the infered only stop progression not remove it"; it used to calm him 3 times as fast as he wound up). At 1 he runs down a random hall (visible on that hall's camera, `sfx.dash`, a caption and a warning line) for `FOX_RUN` (3 s). **Either door** shut when he gets there stops him (the owner's pick): he bangs on it (`sfx.bang`), it costs `FOX_BANG` (4%) power, and he's back in the cove at 0. Both open: DEAD (`updateCharger`).
- **BB** (from Tuesday, after the customers; owner: "have him only be slightly different from BB", "will appear in any room that has guests and laugh, quickly annoying them and causing them to leave quickly, the more guests leave the more strikes you get"). `style: 'laugh'`, `paOnly: true`. He turns up straight in a guest room that has customers (`spawnLaugher`, not Backstage). His drawing is the normal BB with one tooth (`\V/`) and no balloon, with normal blue eyes. Every `BB_LAUGH` (6 s, faster with AI) he laughs (`sfx.giggle`, caption) and one customer in his room walks out **for the rest of the day** (my default; `G.crowd`, `G.walkouts`). Every `WALKOUTS_PER_STRIKE` (3) walkouts is a strike (the owner's pick). When his room is empty he moves to another room with customers. **The PA on his room gets rid of him** (the owner's pick); reporting him on the MAJOR tab is refused with no strike. A room BB emptied counts as having no customers (`crowdHere`), so Freddy's or Chica's clock doesn't run there either.
- A guest anomalee's clock (`hurt`, OBVIOUS from `warn`) only runs while its room has customers, so the PA also buys time. When it runs out someone gets hurt: FIRED.

### Defaults I picked (not from the owner; check with them)

Two doors (Bonnie left, Freddy right); strikes instead of FIRED for a normal anomaly left too long; the PA pausing a guest anomalee's clock; Bonnie only visible in the goggles even once through; one anomalee out at a time on Monday (`majorMax` 1); every number in `config.js` and `MAJOR`. For Foxy and BB: how Power Drain looks and works; Dash switching halls every 2.5 s; a Dash report with nobody dashing being a strike; Foxy's charge bar on infrared; Foxy running down a random hall; customers BB laughs out not coming back; Tuesday's numbers; Foxy and BB at AI 3 on Tuesday (then 5, 8, 11).

### Days and the custom night

`DAYS` has five days (Monday to Friday); Monday and Tuesday are `built`. **Tuesday** (2026-12-04, the owner's cast: "The pirates cove is now open containing both of our new guys") adds Pirate's Cove, Foxy and BB to the three from Monday. Its numbers are my guesses: first anomaly at 15 s, 22–32 s apart, 45 + 35 s, up to 2 at once, first anomalee at 45 s, then 38–52 s apart, one at a time (plus Foxy, who's always there). The others show "coming soon" until the owner sends their cast. The title also shows a **Custom Night** tile ("coming soon", opens after the last day) waiting for the owner's exclusives. **Saturday was removed** on request (2026-12-04: "remove saturday because I have a plan"): ask the owner about their plan before adding anything in its place. Monday was made easier on request (2026-12-04, "just make day one easier"): the first anomaly at 20 s (was 10), 24–34 s between them (was 16–26), only one out at a time (was 2), 45 s SUBTLE + 35 s OBVIOUS before a strike (was 35 + 25), and the first anomalee at 60 s, then 40–55 s apart (was 35, then 22–34). The anomalees' own timings in `MAJOR` didn't change.

**AI levels** (on request, 2026-12-04: "add ai level that will be increased every night to make it harder"; the owner picked: it affects anomalies and anomalees, one level per character, and Days 2–5 stay locked). Each day has `ai: { fre, bon, chi, fox, bb }` (0–20). `aiSpeed(level)` in `config.js` is `1 + (level − 1) × AI_STEP` (0.05): AI 1 plays exactly like the numbers in `DAYS`/`MAJOR`, AI 20 is 1.95× as fast. It divides: a character's anomaly SUBTLE/OBVIOUS times (`anomTimes`), the gaps between new anomalies and anomalees (by the average of the cast's speeds, `aiAverage`), and an anomalee's walking (`step`, `arrive`, `wander`) and its `hurt`/`warn` clock (stored as `m.speed`). The door `window`, `phase` and `shockWindow` don't change, because they're about reaction time. **AI 0 switches a character off** for the day (no anomalies, no anomalee). The shift notes show each one's AI. Levels (Freddy/Bonnie/Chica): Monday 3/3/3 and Tuesday 5/5/4 (the owner's, 2026-12-04: "have day one at 3 and day 2 at 5 and 4"; Monday at 3 plays 10% faster than the eased Monday numbers above), then my first guesses Wednesday 7/7/6, Thursday 10/10/9, Friday 13/14/13. Foxy and BB: Tuesday 3/3, Wednesday 5/5, Thursday 8/8, Friday 11/11 (my guesses). Days 3–5 have only `name` and `ai` until the owner sends their cast.

## How the code is organized

Same layout as the walking version: `index.html` (a page fragment, no doctype), `style.css`, and plain classic scripts in `js/` sharing the global scope (load order matters, names must be unique): `helpers.js`, `config.js`, `data.js`, `sound.js`, `art.js`, `game.js`, `render.js`, `screens.js`, `input.js`, `main.js`. `tools/build.js` makes `dist/` for the website. The test hook is `window.frednomalies` (`state`, `speed`).

## Publishing

Publish with the Artifact tool: `file_path` `index.html`, `root` this folder, and `files` mapping `style.css` and every `js/*.js` to itself. From a new session, first read https://claude.ai/artifact/36YkhxbVztyeuqD3YMSeGf, then publish with that `url`.

## Testing (2026-12-03)

Tested in the Claude desktop app's browser pane (served by a small local server), driving `update(dt)` directly with `frednomalies.speed = 0`: every script parses alone and together; every camera draws with each anomaly; Phantom refused without infrared and fixed with it; Dissect a strike with 1 of 3 pieces found and fixed with all 3; wrong-room reports are strikes; Consume noticed at 36 s (0.6 of 60); Bonnie's whole run (doorway, door shut, cameras cut, phasing in the goggles, early shock refused, shock once through, cameras back); Freddy after you (hidden on camera and without goggles, visible in goggles, rattling, leaving when the right door shuts); Freddy after customers (report, no wandering once reported, PA sends him back); Chica (refused until weakened on infrared, then reported); Bonnie can't be reported; a wrong MAJOR pick is a strike; Chica hurting a customer fires you; power-out; the 5 PM win saving `cleared`; 30 random-input shifts with no errors; phone width with no sideways scrolling.

**Tuesday tests (2026-12-04):** CAM 7 and the 8 report buttons only on Tuesday; the cove picture normal and on infrared; Foxy charging in about 32 s unwatched at AI 3 (about 82 s since 2026-12-06), held still only on infrared (it used to calm him; since 2026-12-06 his bar stays where it was), banging on a shut door (either one, -4% power) and going back, getting you with both doors open; Dash switching halls, a wrong-hall report refused with no strike, the right hall fixing it, Dash with nobody dashing a strike; Power Drain costing 0.2%/s more and stopping once reported; BB turning up in a guest room, each laugh sending a customer out, a strike at 3 walkouts, the MAJOR tab refusing him, the PA removing him; 30 random-input Tuesday shifts and 5 Monday shifts with no errors.

**Not verified:** the sounds by ear (including the new running, banging and laughing), and the balance with a real player.
