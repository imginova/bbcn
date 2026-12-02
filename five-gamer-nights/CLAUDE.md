# Five Gamer Nights: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this project. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide, and [`VOICE-SCRIPT.md`](VOICE-SCRIPT.md) lists every voice line.

## What this is

**Five Gamer Nights** is a free, browser-based **FNAF fan game inspired by Frickbears**, drawn in ASCII art, with **voice acting by the owner**. It was made on 2026-12-01 in the `five-gamer-nights/` folder of the BBCN repository (https://github.com/imginova/bbcn, public). It started as a copy of ASCII FNAF: Line 1's engine (`ascii-fnaf/`: code layout, setup screen, sound engine, flashlight, mask, game loop), cut down to five characters with new rules, new art, a new "gamer" look (neon cyan on deep purple), a story mode and a voice player.

- **Owner:** the `imginova` GitHub account (Jake Harris's son). They're new to programming, so explain changes in plain language and avoid jargon. **They give the art direction and record the voice lines**; Claude builds the rest.
- **Private Artifact link:** https://claude.ai/artifact/D5ma72h93g4Gtz4aNNC7vA (only the owner and people they share it with can open it; see "Publishing" below).
- **Public site:** https://imginova.github.io/bbcn/five-gamer-nights/, live once the branch `add-five-gamer-nights` is merged into `main`. Changes land with a pull request into `main`, like BBCN's.

## Fan game rules (keep these)

- **It stays free.** No price, ads or donations.
- **It must say it's an unofficial fan game.** The title screen and the top bar say so, with "Not affiliated with Scott Cawthon or Five Nights at Freddy's". Don't remove that.
- **Nothing is copied from the real games.** The ASCII drawings, sound effects and tunes are original; the voices are the owner's recordings. The character names are used on purpose.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. Small requests can be done directly.
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits.
- **A harder challenge loses its ✓:** raise that challenge's `v` in `PRESETS`, only for the challenges the change affects.
- **Never wipe saved progress.** The only saved ✓s the game may drop are older versions of a challenge whose `v` went up (`outdated` in `game.js`). Everything else in `store` stays, including the story progress (`night` only ever goes up; there is deliberately no "New game" that resets it: replay old nights from the title's night buttons instead).
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.

## The plan for the game (from the owner, 2026-11-30 to 2026-12-01)

1. **Nights 1 to 5** in order (built). **No phone calls** (owner, 2026-12-01: "remove the phone calls, I know how this works"); they existed briefly with subtitles and were taken out before any were recorded. Don't add tutorial calls back.
2. Then **salvage locations**, FNAF 6 style: an animatronic sits in front of you, you run checks while it creeps closer, then keep or scrap it. The owner chose **no set order** (they come up randomly from the list) and **no fixed number** ("as many as I come up with"). The owner will send the locations later; nothing is built yet. Draft rules Claude proposed (not yet confirmed): hold a button per check, audio lure pushes it back, a limited-use shock knocks it back hard, death line if it reaches you; maybe kept animatronics join the custom night.
3. A **custom night** (built): each character 0 to 20, with challenges.

The owner's tone choice: **funny but still jumpy**.

## Gameplay

- **The night:** 12 AM to 6 AM, 30 real seconds per hour; the clock shows the minute (`clockLabel`).
- **Groups:** `GROUPS` in `data.js`. "In this building since day 1" is the owner's name for the five main characters, NOT a tagline for the game (it briefly sat under the title as one; the owner corrected that). Each group's name is a heading over its faces on the title (`boot` in `main.js`) and over its cards on the custom night screen (`buildSetup`). The salvage locations' animatronics will get groups of their own.
- **Story mode:** `NIGHTS` in `data.js` holds each night's `levels` at 12 AM and an optional `wake` list of level changes by hour (`wakeUp` in `game.js`, run when the clock reaches a new hour; `tonightWake`). On request ("night 1 should have all 5 active, or at least have the characters become active throughout the night"), Night 1 starts with Bonnie 2, Chica 2 and the Puppet 1, then Foxy wakes at 2 AM, Freddy at 3 AM (level 2, then 3 at 5 AM), and the others get a little busier; Night 2 has Freddy waking at 3 AM. Nights 3 to 5 have everyone from 12 AM and no wake list. The pause panel shows the levels as they are right now. `storyNight` (saved as `night`) is the next night to play, 6 once the week is done. The title's big button carries on (`continueNight`), and one button per night replays any night reached; later ones show "locked". The custom night is always open (Claude's choice so it's easy to test; FNAF locks it until the story is done, change on request).
- **Power:** starts at 100%. The monitor, each closed door and the flashlight each drain `UNIT_DRAIN` (0.3%/s). The mask is free. At 0%: doors open, everything shuts off, and Freddy gets you 5 to 13 s later (even at level 0).
- **Flashlight:** hold `F`, the right mouse button or the button. It lights an oval around the pointer in the office, the doorways (`doorLit`) and on the cameras. Doorways are dark: without the light only glowing eyes show (`inDoorway`).
- **Mask:** `W` in the office; can't be worn with the monitor up, and the monitor can't be raised with it on. It covers the view except two eye holes. Only Freddy needs it.
- **Controls:** `A`/`D` doors, `Space`/`S` monitor, `1` to `7` cameras, `W` mask (office) or wind (CAM 7), `F` flashlight, `P`/`Esc` pause, `M` mute. The night pauses by itself when the tab is hidden or the window loses focus.

### The characters (each 0 to 20; 0 = off; a chance to act works L times in 20)

The owner's directions are in quotes.

| Character | Look | Rules as built (`game.js`) |
|---|---|---|
| Freddy | "Slightly boxy, a little tall, and imposing in the right lighting": built from `[ ]` blocks; in your office he's a dark silhouette (`.sil`) with glowing blue eyes until the flashlight lands on him (`freddyLit`), then he shows in full and glows (`.lit-up`) | "Can go down either hall and is only slowed by the door on that side, to fend him off use the mask." Walks `FREDDY.routes` (stage, dining, west or east hall), laughing each move (`sfx.laugh`: the owner's `fre_laugh` recording, louder and further to his side each step). At the door (step 3) he pushes for `freddyPush` (4 s at level 1, 2.5 s at 20); a shut door makes that `FREDDY_SHUT_SLOW` (0.33) as fast, so about 3 times longer, and rattles (`sfx.rattle`). Then he's in your office (`inside`, door shut or not): mask on within `reactWindow` (+1 s if the monitor is up) and held `MASK_HOLD` (2 s) sends him back to the stage. Power-out killer |
| Bonnie | "Basic proportions with the guitar, little lanky, make him look a little zany with movement lines": the `~` marks around him, a gold `[#]==>` guitar | "Goes to the side but needs the door shut a little longer." `BONNIE.route` stage, dining, west hall, LEFT door. He used to go through the arcade (CAM 6) too; on request (2026-12-02, "have left door animatronics not go to the arcade") he doesn't, and `BONNIE_INTERVAL` went from 5 to 20/3 s so his trip takes as long as before (no challenge got harder, so no versions changed). Nobody visits the arcade now; it's still a camera. Shut the door within `reactWindow`, then it must stay shut `bonnieHold` (2.5 s at level 1, 4 s at 20) while he knocks (`sfx.knock`); then a bonk and he goes back. Opening early resets that and gives a fresh reaction window |
| Chica | "Fat, similar to the Frickbears design but with the bib kinda also being an apron and the cupcake having a 1000 yard stare": her bib runs into an apron `(|_____|)`, the cupcake's face is `(._.)` | "Attack the right but can sometimes fake out and go to the left." `CHICA.routes`: R (stage, dining, east hall, RIGHT door) or, with `CHICA_FAKE` (30%), L (the same, then crosses to the west hall and the LEFT door). Picked each trip (`chicaRoute`), shown on the cameras; her footsteps sound from the right until she crosses (`stepSide`). Shut the door within `reactWindow`; she leaves at once |
| Foxy | "Pirate": eyepatch (`#`, black) and hook (`J`) | "Flash on the pirates cove to stop charges, if he charges you have to close the left door but he will take some power." Same as ASCII FNAF: stages in Pirate Cove (CAM 3), `FOXY_FLASH` of light pushes him back one stage, runs `FOXY_RUN` (3 s, shown on CAM 4), shut left door costs `FOXY_COST` (6%) |
| The Puppet | Classic white mask | "Music box, can be wound with a tap and there is a symbol over the cams icon and the music camera when they get low." Box on CAM 7 drains `boxDrain`; one tap of Wind fills it; below `BOX_LOW` a ♪! shows on the Camera button and CAM 7's map button |

**Defaults chosen by Claude, not the owner** (tell them if asked, change on request): every number in `config.js`; the story nights' levels; Freddy entering through a shut door; Bonnie's reaction window restarting when the door opens early; Chica faking 30% of the time; the custom night being unlocked from the start; the challenges; the rooms (Parts & service became an Arcade); the colors.

**Challenges:** 7 in `PRESETS`, hand-ordered, with `FLAVOR`. **5/20** (100 points) is the maximum and stays last.

**Kill tally:** like ASCII FNAF (`countKill`, `kills` in `store`; a power-out death counts for Freddy).

## The voices

- **The recordings** live in `voice/` with tidy names (`fre_kill1.mp3` and so on; the owner's originals were `freddykill_1.mp3`, `freddy laugh.mp3`, `bonniekill1.mp3`, `chicakill1.mp3`, `foxykill1.mp3`, `puppetkill1.mp3`). **`tools/pack-voices.ps1`** (or `node tools/pack-voices.js`) packs them into **`js/voices.js`** (`VOICE_FILES`, base64) so the game can read them even from a double-clicked `index.html` (a `file://` page can't fetch other files). Re-run it after adding a recording. `js/voices.js` is generated: never edit it by hand.
- **Names the game looks for:** `<id>_kill<n>` (death lines, one picked at random, played on the game over screen after the jumpscare: `sfx.deathLine`, started by `showScare`, stopped by `hideScare`), `fre_laugh` (Freddy's moves). See `VOICE-SCRIPT.md`.
- **"Change the quality of the voice lines to fit the game"** (owner, 2026-12-01): there are no audio tools on the Windows computer (no ffmpeg, Node or Python), so the files are left untouched and `sfx.voice` reshapes them live, like an old animatronic speaker: high-pass and low-pass filters, a 1.8 kHz "honk", a wave-shaper crunch, quiet static, optional pitch, wobble (an LFO on `detune`) and echo. `VOICE_FX` and `VOICE_STYLE` in `config.js` hold the settings (Freddy crunchier, with `low: 60` so the filter doesn't cut off his deep voice, Chica muffled, Foxy crunchiest, the Puppet with an echo). **Claude has never heard the result**; the owner judges it.
- **Never change a voice's pitch** (owner, 2026-12-01): they pitch each recording themselves before sending it (Freddy is 4 semitones down) and "don't want the pitches adjusted from what I sent". Every style keeps `pitch: 1` and `wobble: 0` (the wobble wavers the pitch). It used to play Freddy at 0.9, the Puppet at 0.96 and wobble Bonnie and Chica. The `pitch` and `wobble` settings stay in the code but must not be used for the owner's recordings.
- **Volume:** the owner heard a death line during testing and said "that's a tad loud", so `VOICE_FX.vol` went from 1.3 to 0.9; then "the voice lines are still too loud", so it went to 0.5 (a bigger step this time). Keep them on the quiet side.
- Decoding is asynchronous: recordings are ready a moment after the first click or key press (`sfx.init` calls `unpackVoices`). `sfx.voice` can also start partway in (`offset`); nothing uses that since the calls were removed.

## How the code is organized

Same pattern as ASCII FNAF: `index.html` (a page **fragment**), `style.css`, and classic scripts in `js/` sharing the global scope (so **names must be unique across files**): `helpers.js` (`store` prefix `fivegamer:`), `config.js`, `data.js`, `voices.js`, `sound.js`, `art.js`, `game.js`, `render.js`, `screens.js`, `input.js`, `main.js`. `window.fiveGamer` is a test hook (`.state`, `.speed`). `mode` is `'story'` or `'custom'`, `nightNo` the story night, `tonight` tonight's levels; `startNight(n)` or `startNight('custom')`, and `startNight()` replays the same one (Retry).

### The art and the cameras (`art.js`)

- **Full-size characters, not chibi** (owner, 2026-12-01: "instead of the chibi designs could you make actual versions of the character"). Each character is a whole animatronic: `cam` (11 rows tall, on the cameras), `door` (10 wide, in a doorway), Freddy's `office`, and a big `scare` head with an open jaw. Foxy also has `peek` and `half` (Pirate Cove) and `far` / `run` / `near` (his run down the West Hall, a third of `FOXY_RUN` each); the Puppet has `rise` (out of the music box on CAM 7) and the one-line `peek` (the office monitor). The 3-line menu `ICONS` are still little faces, since there's no room for more.
- **Camera poses** (owner, 2026-12-02: "a little bit of inspiration from Frickbears 3", "positioned in the cams creatively instead of just being there"). `POSES` in `art.js` lists, for each room Freddy, Bonnie and Chica can be in, a few ways they show up there: standing, Freddy at a party table in a party hat (`party`), right up against the lens in the dining area (`stare`) or a dark shape with glowing eyes at the far end of a hall (`far`), Bonnie mid guitar solo, sitting on the dining floor playing (his arcade pose went when he stopped going there) or leaning into the West Hall camera (`stare`), Chica toasting with her cupcake (`cheers`), wearing it on her head (`hat`), stuffing pizza into her beak at a table (`eat`), flat on her back by the wet floor sign (`slip`) or peeking in from the edge of the West Hall picture. A pose can hang off the picture's edge (it gets cut off) and `front` ones are drawn over everyone else. `updatePoses` in `game.js` picks one at random each time someone walks into a room and keeps it until they leave (`G.poses`); it only changes how they look, never what they do. The music box on CAM 7 also shows glowing eyes inside while it's low. Claude couldn't find a description of Frickbears 3's own camera shots, so these follow the spirit of the request rather than copying that game.
- **Accent colors** are added after the drawings with `tint(drawing, chars, color)` and `region(drawing, rows, color, cols)` (copied from Line 2), so nobody has to count columns for a mask. The doorway eyes and Freddy's office eyes are found by `findAll(drawing, 'O')`, so moving an eye in a drawing moves its glow too.
- **Cameras like ASCII FNAF: Line 2's** (owner: "redo the cameras similar to line 2"): a 60 x 16 picture (`CAM_W`, `CAM_H`) in a font 0.68 times the office's (`#feed` in `style.css`), so it takes about the same space. The West and East halls are drawn by code (`hallGrid`: frames shrinking toward a far EXIT, lamps, posters, checkered floor, leaning to one side with `HALL_SKEW`); the other rooms are `ROOM_ART` (58 x 14) with `ROOM_TINTS` for neon signs, curtains and flickering screens. People in a hall stand at its near end (`hallSpot`, `inHall` in `render.js`), side by side if there's more than one. `toHtml` joins neighbouring cells of the same color into one `<span>` so the bigger, more colorful pictures stay fast. `input.js` reads `CAM_W`/`CAM_H` for aiming the flashlight on the cameras.

### Gotchas

- **Art is ASCII only.** A ``String.raw`...` `` line can't end with `\` right before the closing backtick: add a trailing space.
- **Accent masks must line up** with their drawing, row for row and column for column (count the blank rows too).
- Keep `<meta charset="utf-8">` in `index.html` and `[hidden] { display: none !important; }` in `style.css`, so double-clicking `index.html` works.
- The loop only runs during a night; don't add timers that run outside one. (`showScare`'s one-off timeout is the exception, as in ASCII FNAF.)
- `onClick` passes the click event to its function, so buttons that start a night use `() => startNight(...)`, never `startNight` itself.

## Hosting

BBCN's `.github/workflows/deploy.yml` (at the repository root) also handles this game: a syntax check step with `working-directory: five-gamer-nights`, then `node five-gamer-nights/tools/build.js` and `cp -r five-gamer-nights/dist dist/five-gamer-nights`. `tools/build.js` wraps the fragment in a full page and copies the scripts (including `js/voices.js`); `voice/` isn't needed online. `dist/` is gitignored. Saves use the prefix `fivegamer:`.

## Publishing (the private Artifact link)

Publish `file_path: index.html` (with `root: five-gamer-nights` when publishing from the repository root) and every other file in `files`: `style.css` and all eleven `js/*.js` (including `js/voices.js`), each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url`.

## Testing

- **No Node.js or Python on the Windows computer.** A PowerShell `HttpListener` script in the session scratchpad served the folder at `http://127.0.0.1:8767/index.html` (adding a doctype in front of the fragment) for the browser pane. The pane doesn't run animation frames in the background, so the tests drove `update(dt)` themselves.
- **Tested on 2026-12-01** (scripted in the browser, sound muted): all six recordings decode (lengths 2.7 to 9.6 s); Bonnie's hold, early opening and leaving; Chica's fake-out (camera, left doorway, footsteps side, sent home by the left door); Freddy's door push (2.5 s open, about 7.6 s shut, rattling), silhouette and lit-up drawing, mask early-off restart, mask sending him home, his death; Foxy's run, bang cost and flash push; the music box warnings, wind and death with the Puppet's death line playing; power-out; story progress (Night 1 win unlocks Night 2, the title's buttons, Night 5 finishing the week); every death message and the kill tally; 40 random-input nights with no errors; phone width (375 px) with no sideways scroll; the camera pictures and jumpscare accents.
- **Not tested:** how the voices actually sound through the filter (never heard by Claude), balance with a real person, holding the right mouse button for real, touch play.
