# Five Gamer Nights

A Frickbears-inspired fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser, with voice acting by the owner. You sit in the office from 12 AM to 6 AM with two doors, a flashlight that works in the doorways and on the cameras, a mask, a monitor with 7 cameras, and a battery that drains whenever you use anything. Story mode is Nights 1 to 5; then there's a custom night where each of the five characters gets a level from 0 to 20. The rules are in the game's **How to play**.

> **A fan game.** Five Gamer Nights is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings and sound effects were made from scratch for this game, and the voices are the owner's own recordings.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/five-gamer-nights/ once it's added to the website (see `CLAUDE.md`).

## Voice lines

[`VOICE-SCRIPT.md`](VOICE-SCRIPT.md) lists every line the game looks for, with its file name, and how a new recording gets into the game.

## How the code is organized

The game is split into files by job. Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: colors (one per character), fonts, layout, the flashlight's glow |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `byLevel` |
| `js/config.js` | **The numbers to tweak**: power, timings, how hard each level is, and the voice filter |
| `js/data.js` | The rooms, all 23 characters (the band and the salvage locations' 18), the locations, difficulties, story nights, challenges and salvage text |
| `js/voices.js` | The voice recordings, packed as text by `tools/pack-voices` (never edit it by hand) |
| `js/sound.js` | Every sound effect (generated in code), and the voice player with its animatronic speaker filter |
| `js/art.js` | The ASCII pictures: rooms, the office and the band's drawings |
| `js/art-salvage.js` | The first three salvage locations' 18 animatronics, and the furniture in the walk screen's rooms |
| `js/art-salvage2.js` | The second three locations' 18 animatronics (Fazbear's Fright, Candy's, the Pizzaplex), and their rooms |
| `js/art-salvage3.js` | Flipside's six, the four secret friends and the Angel, and Flipside's rooms and glitches |
| `js/art-places.js` | Pictures drawn by code: the vent map, the walk screen's rooms and map, spots in the office |
| `js/game.js` | The rules: what the band does, doors, power, winning and losing |
| `js/tools.js` | Tokens, the SHOP tab, the beartrap, the vents and audio lure, the heater, fan and temperature, the shock |
| `js/threats.js` | The rules for the first three salvage locations' 18 animatronics |
| `js/threats2.js` | The rules for the second three locations' 18, plus "jolts" (short jumpscares) and things getting jammed |
| `js/threats3.js` | The rules for Flipside's six, the secret friends on your nights, and Night 6 with the Angel and the secret ending |
| `js/arcade.js` | Toy Freddy's four arcade games on CAM 6 |
| `js/salvage.js` | The run between the nights: the difficulty, walking a location in first person and salvaging, money, Mendo and his shop and quiz, the secret route, the ending |
| `js/render.js` | Draws the night onto the screen (never changes the rules) |
| `js/screens.js` | Switching screens, the title with its story nights, the custom night grid, the pause panel, the win and game over screens |
| `js/keys.js` | Changeable keybinds: which key does what, saving your choices, and the Controls panel |
| `js/input.js` | Mouse and keyboard controls, including aiming the flashlight and rubbing Blank's scribbles off |
| `js/main.js` | The game loop and start-up |
| `voice/` | The original recordings |
| `tools/build.js` | Builds the public website copy in `dist/` |
| `tools/pack-voices.ps1` / `.js` | Packs `voice/` into `js/voices.js` |

The scripts are loaded in that order at the bottom of `index.html`, and **the order matters**: each file can use what the files above it made.

## Changing things

- **Make something easier or harder:** change its numbers in `js/config.js`. Most are written as `byLevel(level, at1, at20)`: the value at level 1 and the value at level 20.
- **Change a story night:** its levels are in `NIGHTS` in `js/data.js`.
- **Change how the voices sound:** `VOICE_FX` and `VOICE_STYLE` in `js/config.js`.
- **Add a challenge:** add a line to `PRESETS` in `js/data.js`, and a line of flavour text to `FLAVOR`.
- **Made a challenge harder?** Raise its `v` in `PRESETS` (for example `v: 1` to `v: 2`), so its ✓ has to be earned again. Only do this for the challenges your change actually affects.
