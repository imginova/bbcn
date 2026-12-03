# Freddnomalees: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**Freddnomalees** is the owner's own FNAF fan game idea (pitched 2026-12-03), drawn in ASCII and played in the browser. It lives in the `freddnomalees/` folder of the BBCN repository (https://github.com/imginova/bbcn, public). It shares no code with the other games in the repo; its walking view uses the same ray-casting idea as Five Gamer Nights' locations, rewritten here.

- **Owner:** the `imginova` GitHub account (Jake Harris's child). They're new to programming, so explain changes in plain language and avoid jargon.
- **Private Artifact link:** https://claude.ai/artifact/REbCqmaoNojGgBuxZxjR5i (only the owner and people they share it with can open it).
- **Public site:** https://imginova.github.io/bbcn/freddnomalees/ (redeployed when a pull request is merged into `main`).

### The owner's pitch (their words, 2026-12-03)

"This game will take place during the day at a Freddy's location where you are the anomalee checker to make sure the anomalees that help power the animatronics don't come out and reveal themselves, which could get people killed and more importantly you fired. Also try not to die. The anomalees will be scarier: a mix of the Nightmares and the Phantoms design-wise, and variants of the main cast. Each day the place is expanded a little and a few more guys will appear. Have anomalees be able to be of anyone."

**Choices the owner made when asked:** look around with **cameras from the office and by walking** to rooms in first person; stop an anomalee by **reporting it plus a tool** (the IR goggles); anomalees are **only this location's own cast** (any of them); **a 7-day week** (they first picked 5 days, then asked for "day 6 and 7 also"), no endless mode.

## Fan game rules (keep these)

- **It stays free.** No price, ads or donations.
- **It must say it's an unofficial fan game.** The title screen says "Not affiliated with Scott Cawthon or Five Nights at Freddy's". Don't remove that.
- **Nothing is copied from the real games.** Drawings, sounds and the band's tune are original.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits.
- **Never wipe saved progress.** The only saved keys are `cleared` (days finished, a list that only grows) and `muted`, with the prefix `freddnomalees:`. Never remove or shrink anything saved.
- **After every change, republish the private Artifact link.**
- **Land changes with a pull request** into `main`.
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.

## The week

`DAYS` in `data.js`. Only Monday is built (`built: true`); the others show on the title as "coming soon" with what they'll bring. The roster for days 2 to 7 was proposed by Claude and the owner hasn't changed it yet; ask before building a day.

| Day | Opens | New cast | Status |
|---|---|---|---|
| Monday | Show Stage, Dining Area, Office | Freddy, Bonnie, Chica | **Built** |
| Tuesday | Pirate Cove | Foxy | Planned |
| Wednesday | Arcade, Prize Corner | Balloon Boy, the Puppet | Planned |
| Thursday | Backstage, Parts Room | the Endoskeleton, the spare Bonnie head | Planned |
| Friday | Safe Room | Golden Freddy | Planned |
| Saturday | Kitchen, Party Room (a birthday rush) | Spring Bonnie | Planned |
| Sunday | the Basement, where the anomalees come from (the finale) | Fredbear | Planned |

**To build a day:** give its rooms `spots` and `crowd` in `ROOMS` (they already have grid positions), add a camera picture to `ROOM_GRIDS` in `art.js` (and furniture to `WALK_PROPS` in `render.js` if wanted), add the new animatronics' drawings to `SPRITES` (`body`, `twisted`, `icon`, `twistedIcon`, plus accents) and a `--c-<id>` color, mark them `built` in `CAST`, and fill in the day's entry in `DAYS` (copy Monday's fields: `rooms` is the full list of open rooms that day, `cast` everyone who can turn). Days build on each other: Tuesday's rooms are Monday's plus Pirate Cove.

## Gameplay (as built)

- **The shift:** 9 AM to 6 PM, `HOUR_SECONDS` (25) real seconds per hour, so 3 min 45 s. A chime each hour. Reaching 6 PM wins and saves the day in `cleared`.
- **Walking** (`walk.js`): the restaurant is a 3 × 4 grid of rooms, each 5 × 5 floor tiles (`ROOM_TILES` 6 with the wall). `buildMap` opens only today's rooms and puts a doorway between open neighbours. W / S or arrows walk, A / D turn, Q / E step sideways; held buttons for the mouse and touch. The first-person picture is a ray caster (`walkView`): walls are colored by the room they belong to (`rw-<room>`), people and furniture are billboards that pick a drawing by distance (`atDistance`: full body under 3.6 tiles, face under 7, then two dots). `WALL_SCALE` sets how tall things look. A small map beside the view shows the open rooms and where you are.
- **Sitting in the office** (on request 2026-12-03: "have the office be a sit and survive", "fnaf style office with the ability to turn"): every shift starts sitting (`G.sitting`), and walking into the office sits you down again (`sitDown`). You turn between three walls (`FACES`, `G.face`, `turnOffice`) with A / D, the arrows or the Turn buttons; the view is a fixed picture per wall (`officeGrid` in `art.js`, plus whatever is in the office drawn on top by `officePicture` in `render.js`):
  - **Front:** the desk, the camera monitor (Space), the door (F) and the flash (V); "Get up" (W) puts you in the office doorway (`standUp`, `doorwayPoint`) to walk the restaurant, but not while the door is shut.
  - **Left wall:** the goggle charger (1, `toggleCharger`). The goggles only charge there (`G.charging`, `IR_CHARGE` 15%/s) and can't be worn while charging; pressing G takes them off it, but only from this wall.
  - **Right wall:** the fuse box. Hold 1 (or the button) for `REBOOT_TIME` 3 s to fix every camera with no signal; hold 2 for `RESET_TIME` 5 s to reset tripped power to `RESET_POWER` 25% (`G.reboot`, `G.reset`, `held.reboot`/`held.reset`; turning away lets go).
  - Which buttons show depends on where you are (walking, sitting and which wall, or at the monitor): the `shown` list in `renderGame`.
- **Cameras:** only sitting, facing the front. Space or C raises the monitor, 1, 2... pick a camera; it costs `MONITOR_DRAIN` 0.3%/s of power. Camera pictures are 60 × 16 (`camPicture` in `render.js`): the room (`ROOM_GRIDS`), the animatronics on their `spots`, the customers (`CAM_KID`/`CAM_ADULT`, head and shoulders), tables in front, then anyone at the front, then the border again on top so someone peeking in at the edge is cut off. When an anomalee turns OBVIOUS it has `CAM_BREAK_CHANCE` (35%) to knock out its room's camera (`G.broken`): "NO SIGNAL" (`noSignal`) and a dashed red camera button until you reboot the cameras.
- **Report choice names** (on request: "don't make up weird names for things"; the owner picked the report choices as the weird ones): the player sees Gone, Wrong place, Two of them, Looks wrong and Invisible (`KINDS[...].name`). The code still calls them missing, moved, extra, twisted and phantom. Other renames at the same time: "Office power" → Power, "PA" → speaker, "Contained" → Reported (`G.reported`), "Hunting Bonnie" → Bonnie.
- **Anomalees** (`G.anoms`, `game.js`): a new one every `gap` seconds (Monday 20 to 30 s, first at 12 s), at most `maxAt` (2) at once, one per animatronic. Kinds (`KINDS` in `data.js`), picked by weight (Monday: Gone 2, Wrong place 2, Two of them 2, Looks wrong 2, Invisible 1; no Invisible ones before `phantomHour` 12 PM):
  - **Gone** (`missing`): gone from their home spot.
  - **Wrong place** (`moved`): gone from home and standing on a free spot in a room with a camera. It can be reported as Wrong place where it is, or as Gone in its home room.
  - **Two of them** (`extra`): a second copy on a free spot.
  - **Looks wrong** (`twisted`): at home, with red `@` eyes while SUBTLE (`tell`), then the full twisted drawing once OBVIOUS. The goggles always show the full twisted shape.
  - **Invisible** (`phantom`): invisible except in the goggles; it puts one line of static on its camera (three, plus "!! SIGNAL INTERFERENCE !!", once OBVIOUS). It's the only kind that can't be reported from a camera (`ir: true`): go there, goggles on. It starts coming for you (below) as soon as it's OBVIOUS, slower (`PHANTOM_STEP` 8 s, `PHANTOM_SPEED` 0.55), silent on foot, invisible on cameras and in normal sight, whispering from its side while it's in your room.
- **Stages:** SUBTLE for `stage1` (Monday 45 s), OBVIOUS for `stage2` (30 s), then its time is up (`timeUp`). Every anomalee shows that it's OBVIOUS: red blinking eyes (`.glare`), floating red eyes where a Gone one should be, a line of static on its camera, a low hum while you're in its room (`HUM_EVERY`), and the band's tune going out of tune while it's on the stage.
- **Who goes after whom** (on request 2026-12-03: "some characters only attack you and others only go after the customers, but most do both"): `goes` in `CAST`. When time is up, `'customers'` ones show themselves to the customers (**FIRED**, even if you're in the room), `'you'` ones come for you, `'both'` ones do with `HUNT_CHANCE` (50%), otherwise FIRED. Monday: Freddy and Chica both, Bonnie only you. Planned: Foxy, the Endoskeleton and Golden Freddy only you; Balloon Boy and the spare Bonnie head only customers; the Puppet, Spring Bonnie and Fredbear both (Claude's picks). The shift notes list them (`GOES_TEXT`).
- **Coming for you** (`startHunt`, `updateHunter`, `a.hunt`): it leaves its spot (a Two of them's or Invisible's original stays home) and walks one room closer to you every `HUNT_STEP` (7) s by the shortest way (`nextRoomToward`, a breadth-first search), entering through the doorway it used (`enterRoom`), with a footstep (`sfx.stomp`) louder the closer it is. On the cameras it's drawn big at the room's `hunt` spot; in the office's front view it's in the doorway, then over your desk once it's close. In your room it walks straight at you at `HUNT_SPEED` (0.6 tiles/s) and kills at `HUNT_REACH` (0.8). Stage → dining → office takes about 14 s, then about 3.4 s from the office doorway to the desk. **Report it to its face** with the goggles on: any choice counts (without goggles it's refused, no strike). It can't be reported from a camera.
- **The office tools**, all on **power** (`G.power`, `POWER_MAX` 100% a day; the goggles stay separate):
  - **Door** (F, sitting, facing the front; `setDoor` turns its doorway tile into a wall, value 2, drawn as steel bars `door-shut`): drains `DOOR_DRAIN` 2.5%/s. One that reaches it stands outside banging (`bangT`, one bang a second; the front view shows its red eyes through the bars) for `DOOR_GIVE_UP` (4) s, then gives up and goes back to its spot SUBTLE again with its age reset (`giveUp`); it's still an anomalee to report. If the door opens while it's banging, it comes in.
  - **Flash** (V, sitting, any wall, monitor down): `FLASH_COST` 10%; freezes everything in the office or banging on the door for `FLASH_STUN` (4) s (and pauses a waiting one's timer). The view glows softly (`.view.flash`), no strobe.
  - **Speaker** (X or the button under the cameras): `SPEAKER_COST` 8%; for `SPEAKER_TIME` (8) s, ones coming for you that aren't already in your room head for the camera's room instead (and wait there). The camera shows "((( HAPPY BIRTHDAY! )))".
  - **Power trips** at 0% (`tripPower`): the door opens, the monitor goes down and can't come back up, the flash and speaker refuse, until you reset it at the fuse box.
- **Surprises in the office** (on request: "have them appear within your office sometimes"): `visitAt` in `DAYS` (Monday first after 60 s, then every 50 to 80 s); while you're sitting, one appears (`officeVisit`) by the wall you're NOT looking at (left or right; random if you face the front), one of the cast that isn't out yet and isn't customers-only, with a creak from that side (`sfx.creak`). It waits `OFFICE_WINDOW` (6) s, then lunges at `OFFICE_LUNGE` (2.5 tiles/s). Turning to it plays a sting (`sfx.sting`, `hunt.seen`); until you've seen it the line under the view says nothing. `officeSide` decides which wall something in the office is by. Flash it, goggles on, report it.
- **Reporting:** R opens the report panel for the room you're in, or, with the monitor up, the room on the camera (`reportRoom`; not on a camera with no signal); 1 to 5 or a click picks. Right: it's reported (`G.reported`). Wrong: a strike; `STRIKES_MAX` (3) strikes and you're FIRED. Invisible refuses on a camera and without the goggles on, with no strike (`needs-ir` dashes that button). `REPORT_COOLDOWN` 1 s between reports. The line under the view warns about anything coming at you (`warning()` in `render.js`).
- **IR goggles:** G. Heat view: walls and floor dark green, animatronics cold green (`ir-cold`), customers warm yellow-green (`ir-warm`), anomalees white hot (`ir-hot`), furniture `ir-prop`; in the office the whole wall turns green. Gone ones have nothing to show. `IR_DRAIN` 6%/s (about 17 s from full).
- **Customers:** `crowd` people per room (Monday 4), random places from the room's `crowd` list, kids and grown-ups in four shirt colors. They're there so a reveal has witnesses; they don't move.
- **Pause:** P or Esc (Esc first closes the report panel). The shift also pauses when the tab is hidden or the window loses focus. M mutes.

**Defaults chosen by Claude, not the owner** (tell them if asked, change on request): every number in `config.js` and in Monday's `DAYS` entry; the rules for each kind; Wrong place also counting as Gone at home; no strike for a refused report; a reveal to customers ending the day at once; who goes after whom for each character; any report stopping one in your room; what's on each office wall; the door, flash and speaker and their costs; the monitor using power; the power reset giving 25%; cameras breaking 35% of the time; surprises appearing by the wall you're not facing; the new plain names; customers standing still; the drawings, colors and the warm "day shift" look; days 2 to 7.

## How the code is organized

`index.html` (a page **fragment**: no doctype, html, head or body), `style.css`, and classic scripts in `js/` sharing the global scope (so **names must be unique across files**), in this load order: `helpers.js` (`$`, `store`, `pick`, `rand`, `weightedPick`), `config.js` (tuning), `data.js` (`ROOMS`, `CAST`, `KINDS`, `DAYS`), `sound.js` (`sfx`, all generated with Web Audio; `BAND_SONG`), `art.js` (grid tools, accents, `SPRITES`, customers, furniture, camera rooms), `walk.js` (the map and the ray caster), `game.js` (`G`, `update`, anomalees, reporting, goggles, endings), `render.js` (draws `G` each frame), `screens.js` (title, shift notes, pause, endings, How to play), `input.js` (keys and clicks), `main.js` (the loop, `window.freddnomalees` test hook, `boot`).

- The loop only runs during a shift (`wakeLoop`), never on menus or while paused. Don't add timers that run outside a shift (the jumpscare's one-off timeout is the exception).
- `figures()` in `game.js` is the one list of who should be drawn where and how; the cameras and the walking view both read it, so a new anomaly look goes there.
- Art is ASCII only. A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space. Accents are added with `tint` and `region` after the drawings.
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`, so double-clicking `index.html` works.

## Hosting

BBCN's `.github/workflows/deploy.yml` (at the repository root) also handles this game: a syntax check step with `working-directory: freddnomalees`, then `node freddnomalees/tools/build.js` and `cp -r freddnomalees/dist dist/freddnomalees`. `tools/build.js` wraps the fragment in a full page and copies the scripts listed in `index.html`. `dist/` is gitignored.

## Publishing (the private Artifact link)

Publish `file_path: index.html` with `root` set to this folder and every other file in `files`: `style.css` and all eleven `js/*.js`, each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url`.

## Testing

- **No Node.js or Python on the Windows computer.** A PowerShell `HttpListener` script (in the session scratchpad) served this folder at `http://127.0.0.1:8771/index.html`, adding a doctype, for the browser pane. The syntax check ran in the page (each script through `new Function`, then all of them together).
- **Tested 2026-12-03** (scripted in the browser, sound muted): all 11 scripts parse alone and together; walking from the office to the stage through both doorways; the monitor refusing away from the desk; anomalees spawning; a wrong report giving a strike; a right report containing it; Moved reported as Missing at home; Twisted refused without goggles (no strike) and accepted with them; three strikes FIRED; a reveal away FIRED and in the room DEAD (with the jumpscare); goggles draining, charging in the office and refusing with no battery; a phantom walking stage → dining → office, coming in through the doorway and killing about 3.7 s later (DEAD message), and the same phantom seen white hot in the goggles and reported; the 6 PM win saving `[1]`; 6 shifts of random input with no errors; every screen at phone width (375 px) with no sideways scroll; the camera pictures and the walking view by eye.
- **Not tested:** the sounds by ear, how it feels to a real player (the timings are first guesses), touch play on a real phone.
- **Tested 2026-12-03, hunters and the office** (scripted, sound muted): Bonnie always hunts; Chica goes to the customers or hunts depending on the coin; a customers-only temperament never hunts; a hunter's route stage → dining (7.1 s) → office (14.2 s) → DEAD (17.6 s); the shut door blocking you in, the hunter banging outside it from 14.1 s and giving up at 18.2 s back on its spot SUBTLE (power 100 → 55), coming in if the door opens mid-bang, and the steel bars drawn in the view; the hunter drawn on the Dining camera; reporting a hunter refused without goggles (no strike) and contained with them; the flash costing 10% and freezing a hunter for 4 s; the PA pulling a hunter from the dining area back to the stage; an office visitor appearing on monitor-down, killing after 5.8 s, surviving a flash and being contained; office power running out opening the door; 8 shifts of random input (all tools) with no errors; phone width with 10 buttons.
- **Tested 2026-12-03, the sit-and-survive office** (scripted, sound muted): every shift starts sitting, facing the front; A / D turn and stop at the end walls; the charger charging (40 → 70% in 2 s) and G taking the goggles off it; reporting Wrong place from the Dining camera; Invisible refused on a camera (no strike); a wrong camera report giving a strike; a camera knocked out ("NO SIGNAL") and fixed by holding 1 at the fuse box; the power tripping (door opens, monitor refuses) and reset to 25% by holding 2; getting up into the dining area and sitting back down by walking back in; getting up refused with the door shut; a surprise appearing by the wall behind you with no warning text, then seen, flashed and reported after turning; one killing after 6.5 s if left; one from the stage killing you sitting at 17.6 s, and the door holding it off; each wall's picture by eye.
