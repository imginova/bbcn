# ASCII FNAF 1: Expanded: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**ASCII FNAF 1: Expanded** is a free, browser-based **FNAF fan game** in ASCII art: the first game's pizzeria with 13 characters, **six story nights** (characters join a few at a time) and a **custom night**. It's the first of a series: the owner said on 2026-12-29 they'll make "expanded versions of fnaf games with a good few nights and a custom night", sending a roster and the night order for each. It was made on 2026-12-29 in the `ascii-fnaf-1-expanded/` folder of the BBCN repository (https://github.com/imginova/bbcn, public), on the branch `add-fnaf1-expanded`, by copying ASCII FNAF: Line 2's code (`../ascii-fnaf-2/`) for its small font (on request: "use the smaller font size like ascii fnaf 2"), layout, captions strip and shock button, and rewriting the rules, art, sounds and look.

- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain in plain language.
- **Private Artifact link:** https://claude.ai/artifact/EX6KUznZwk3rCrwstKKBMj (only the owner and people they share it with can open it; see "Publishing" below).
- **Public site:** https://imginova.github.io/bbcn/ascii-fnaf-1-expanded/ once merged into `main` (`.github/workflows/deploy.yml` checks and builds it).
- **Its own saves:** prefix `asciifnaf1x:` (`store` in `helpers.js`): `levels` (custom night), `nightsBeaten` (the highest story night beaten), `best`, `cleared` (challenge ✓s as "Name v1"), `kills` ({ id: count }), `muted`. Never mix with the other games' prefixes.

## Fan game rules (keep these)

- It stays free. It says it's an unofficial fan game ("Not affiliated with Scott Cawthon or Five Nights at Freddy's") on the title and the top bar.
- Nothing is copied from the real games: the drawings, sounds, the power-out tune and Phone Guy's lines are all original (his lines were written for this game, none copied from the real calls). The character names are used on purpose.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email in files or commits. Land changes with a pull request into `main`.
- **A harder or reworked challenge loses its ✓:** raise that challenge's `v` in `PRESETS`, only for the challenges the change affects.
- **Never wipe saved progress.** The only saved ✓s the game may drop are older versions of a challenge whose `v` went up (`outdated` in `game.js`). `nightsBeaten` only ever goes up. Everything else in `store` stays.
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.
- **Defaults chosen by Claude are flagged** (below), so the owner can change them.

## The owner's design (2026-12-29)

**Mechanics:** door, cameras and fan, all on the keyboard. **Nights** (owner's order): Night 1 Chica, Bonnie, Phone Guy. Night 2 + Freddy, Hallucination Bonnie. Night 3 + Foxy, Endo-01, Cupcake. Night 4 + Dark Foxy, Sugar, Golden Freddy. Night 5 takes out Cupcake, Freddy and Hallucination Bonnie and adds the remaining ones (the owner wrote "the 3 remaining"; only Purple Freddy and Sparky were left, and they chose "just those two"). Night 6 has everyone. Then the custom night.

**Answers to Claude's questions:** the name; heat **rises over time** and the fan cools it; Hallucination Bonnie's and Purple Freddy's scare **raises the heat** (the owner's "increase power by an amount"); Night 5 adds just Purple Freddy and Sparky. **Later requests the same day:** the small font like Line 2; **Phone Guy works like ASCII UCN's** (ring, raise the monitor and press MUTE; an unmuted call plays as captions and ducks every other sound); custom night challenges range **from about Night 4 to harder than Night 6**; cameras are **numbered 1 to 11**, not FNAF 1's 1A/1B... (keys 1–9, 0 for CAM 10, - for CAM 11).

## How a night works

- **Clock:** 12 AM to 6 AM, `HOUR_SECONDS` (30) per hour. A night card ("NIGHT 3", who's new, who left; `introHtml` in `render.js`) shows for 3.2 s first, and the clock waits for it (`G.introUntil`, `introShowing()`).
- **Power:** 100%. The monitor, each closed door and the fan drain `UNIT_DRAIN` (0.2%/s); a shock costs `SHOCK_COST` (0.5%). At 0%: doors open, everything shuts off, a made-up tune plays (`sfx.powerTune`) and Freddy gets you after 5–13 s (`POWER_OUT_WAIT`).
- **Heat:** starts at `HEAT_START` (65°), rises `HEAT_RISE` (0.45°/s), the fan takes off `FAN_COOL` (1.4°/s), between `HEAT_MIN` (60) and `HEAT_MAX` (120, owner). The HUD shows TEMP, amber from 75°, red from 100°; the thermostat beeps every 5 s at 100°+ on nights with Freddy.
- **Map** (`ROOMS`, `LINKS`, `DIST` flood fill in `data.js`): CAM 1 stage, 2 dining area, 3 Pirate Cove, 4 West Hall, 5 W. Hall corner (→ LEFT door), 6 supply closet, 7 East Hall, 8 E. Hall corner (→ RIGHT door), 9 backstage, 10 kitchen (camera broken, sound only, like FNAF 1), 11 restrooms. The halls are drawn by code (`hallGrid`, from Line 2); the other rooms by hand (`ROOM_ART`, `ROOM_TINTS`). Everyone who walks has a spot per room (`ROOM_SPOTS`, `SPOT_OF`).
- **Unlocking:** Night n+1 opens when night n is beaten; the custom night when Night 6 is (`nightsBeaten`, `customUnlocked`, the title's `#nightList` from `renderTitle`). Retry replays the same night (`lastNight`, 0 = custom).

## The characters

Level L = an L/20 chance at each move chance (`moveChance`), unless said otherwise. Story-night levels are in `NIGHTS` (Claude's first guesses, ramping up each night; Night 1 was raised from 3 to 5 after the bot test).

| Character | Rules as built | Owner / default |
|---|---|---|
| Bonnie | `BONNIE.next`: stage → dining → backstage or West Hall → supply or W. corner → LEFT doorway, a footstep each move (`sfx.step`, louder closer). Shut the left door: straight back to the stage. `reactWindow` (4.0 s at 1 to 2.9 s at 20) or he gets you | Owner; the path is a default |
| Chica | Same on the right: stage → dining → restrooms or kitchen → East Hall → E. corner → RIGHT doorway | Owner; the path is a default |
| Phone Guy | Like ASCII UCN (on request): `phoneWait` (45–60 s at 1, 18–26 s at 20; the first call 3–6 s into the night), rings `PHONE_RING` (3.5 s; the phone on the desk blinks red, and a banner says so). Raise the monitor and press MUTE (`#btnHang`, or N): `mutePhone`. Unmuted: the call plays a line every `PHONE_LINE` (4 s) as a caption on the strip above the view (`renderSubtitle`), and `sfx.duck(true)` turns every other sound down to `PHONE_DUCK` (12%) until it ends. The first call of a story night explains who's new (`FIRST_CALLS`), later ones are short (`OTHER_CALLS`), the custom night has `CUSTOM_CALL`. He never kills | Owner (via ASCII UCN); his lines are Claude's |
| Freddy | Moves only when warm (owner): every second `freddyChance` = level/300 from 75°, level/100 from 100°. Route stage → dining → East Hall → E. corner → RIGHT doorway (4 moves, never backwards, owner), a laugh each move. From the corner, with the right door shut he bonks and stays. In the doorway: `reactWindow` to shut it; then he's back in the corner. Also the power-out killer | Owner; the door handling is a default |
| Hallucination Bonnie | Every `hbWait`, the hallucinations flash over everything (`#halluc`: a hollow Bonnie face and IT'S ME) for `hbTime` (6 s at 1 to 3.5 s at 20). Fan on for `HB_FAN` (1 s): gone. Else a mini jumpscare (`miniScare`): the monitor drops and +`HEAT_SCARE` (10°). Not a death | Owner |
| Foxy | Pirate Cove (CAM 3). Gets ready a stage at a time (`FOXY_INTERVAL` 5 s chances) only while the cove isn't watched; watching it holds him, and `FOXY_CALM` (1.2 s) of watching pushes him back a stage. Stage 3: runs (`FOXY_RUN` 3 s, seen on CAM 4). Left door shut: bang, −`FOXY_COST` (5%, owner). Open: death | Owner; the watch-to-push-back is a default |
| Endo-01 | Every `endoWait`, in a random doorway with static (`sfx.endoIn`, from that side), drawn in the doorway (no lights in this game). Shut that door within `endoWindow` (reaction + 0.5 s). Already shut: leaves at once (so both shut works, owner) | Owner |
| Cupcake | Every `cupWait`, at one of `CUP_SPOTS` (3 in the office, 5 on cameras), with a chirp (`sfx.cupIn`, then `cupChirp` every 2.5 s). Click him (`.cup-hit` cells, `pointerdown` on `#officeArt` / `#feed`) within `cupTime` = 70 − 3 × level s (67 s at 1, 10 s at 20) | Owner wrote "(70-ai x 3 seconds"; Claude read it as 70 − 3 × level |
| Dark Foxy | Looks like Foxy (owner) with hollow white eyes, a darker color (`darkCopy` in `art.js`). Every `darkWait` he's the one in the cove for `darkStay` (8–12 s); watching him fills `anger` (growls), at `darkStare` (3 s at 1 to 1.4 s at 20) he runs to the left door like Foxy (5% if blocked). Looking away cools it (`DARK_COOL`). While he's in the cove, watching doesn't calm Foxy | Owner; the visits are a default |
| Sugar | A cat (owner: "hates cameras"). Monitor down: every `SUGAR_INTERVAL` (5 s) a chance to move toward the office, either side. Monitor up: every `SUGAR_FLEE` (1.2 s), always (no level chance; on request 2026-12-30, "take less time to move away"), to the next room furthest from the camera you're on (never into the office; stays if it can't get further). That only made challenges easier, so no versions changed. Doors don't stop Sugar; getting in is death. A meow from that side in a hall corner (`sfx.meow`) | Owner; the exact rule is a default |
| Golden Freddy | On each flip down, `goldenChance` (level/20 × 0.6), never on two flips in a row (owner, `G.gol.last`). Flip the monitor back up within `goldenWindow` (2.6 s at 1 to 1.6 s at 20) | Owner; the 0.6 is a default |
| Purple Freddy | Wanders from camera to camera (`movePurple`, not the kitchen). Watching his camera `pfStare` (3.5 s at 1 to 1.6 s at 20) in a row: mini jumpscare like Hallucination Bonnie's (owner), then he moves on. He glows while watched | Owner |
| Sparky | Every `sparkyWait`, banging in the kitchen (`sfx.clang`; `*BANG*` on CAM 10). Go to CAM 10 and press Controlled shock (`#btnShockCam`, or X; `shockKitchen`) within `sparkyTime` (12 s at 1 to 6 s at 20) | Owner (FNAF 3's controlled shock) |

## Challenges

12 in `PRESETS` (`data.js`), with `FLAVOR` text, ranging from about Night 4 to harder than Night 6 (on request): Back to work, Classic crew, Ring ring, Heat wave, Fox den, Uninvited, Pets, Seeing things, Everyone at 10 (≈ Night 6), Night 7, Everyone at 15, All 20 (the maximum, 260 points). Each themed one pushes its theme high with a crowd behind it, so it isn't easier than Night 4. Heat wave and Uninvited got Foxy and a few others after the first bot test showed them ending with 89% and 97% power.

## Balance test (2026-12-29, a bot in the browser pane, not in the repo)

A bot that reacts after 0.8 s to each cue, one action every 0.25 s: shuts doors on anyone in a doorway, flips up for Golden Freddy, mutes the phone, runs the fan above 72° (or for the hallucinations), finds Cupcake 3 s late, shocks Sparky, looks away from Purple Freddy and Dark Foxy, watches Sugar's room once Sugar is 2 moves away, checks the cove every 6 s. It knows where everyone is without looking, so it plays better than a person. Results (8 tries per night, 6 per challenge): every night 8/8 (power left: Night 1 100%, Night 2 ~89%, Night 3 ~54%, Night 4 ~47%, Night 5 ~49%, Night 6 ~34%); challenges all won except a few Golden Freddy deaths (Classic crew 5/6, Everyone at 15 4/6), ending power ~25–60% for the middle ones, ~15% Everyone at 15, ~8% All 20.

**Not tested yet:** a person playing it, the sounds heard by a person, phone layout, the live deploy.

## How the code is organized

The same split as Line 2: `index.html` (a page **fragment**), `style.css`, and classic scripts in `js/` sharing the global scope (so **names must be unique across files**): `helpers.js`, `config.js`, `data.js`, `sound.js`, `art.js`, `game.js`, `render.js`, `screens.js`, `input.js`, `main.js`. `window.asciiFnaf1x` is a test hook (`.state`, `.speed`).

### Gotchas

- **Art is ASCII only.** A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space.
- Things redrawn often (Cupcake) react on **pointerdown**, not click.
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`, so double-clicking `index.html` works.
- The loop only runs during a night; don't add timers that run outside one.
- `toHtml` groups neighbouring same-colored cells into one `<span>` (Line 2's speed fix): keep it that way.
- Ids the code refers to directly: `fre` (the power-out), `hbn`/`pfr` (mini scares), `fox`/`dfx` (the cove).

## Testing

- No Node.js on the Windows computer: a PowerShell `HttpListener` script (`serve.ps1` in the session scratchpad) served the folder at `http://127.0.0.1:8768/index.html` (adding a doctype) for the browser pane. Drive the game from the page: `G.introUntil = 0`, `update(0.05)`, `renderGame(performance.now())`.
- **Tested on 2026-12-29** (scripted): every character's appear / counter / death or scare; Freddy cool vs hot, held at the corner by the shut door; Phone Guy ring, MUTE only with the monitor up, unmuted call plays and ends; Golden Freddy never on back-to-back flips (23 of 60 flips, none in a row); power-out; winning Night 1 unlocks Night 2; 54 random-input nights over every night and challenge with no errors; screenshots of the title, office, doors, cameras, cove, hallucinations and night card.

## Publishing

- **Private Artifact:** publish `index.html` with `files` for `style.css` and the 10 scripts, each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url` (without it, a new separate link is made).
- **Public site:** `.github/workflows/deploy.yml` builds it with `tools/build.js` and copies it to `dist/ascii-fnaf-1-expanded`.
