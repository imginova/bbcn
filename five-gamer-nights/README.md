# Five Gamer Nights

*In this building since day 1.*

A Frickbears-inspired fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser, with voice acting by the owner. You sit in the office from 12 AM to 6 AM with two doors, a flashlight that works in the doorways and on the cameras, a mask, a monitor with 7 cameras, and a battery that drains whenever you use anything. Story mode is Nights 1 to 5, each starting with a phone call; then there's a custom night where each of the five characters gets a level from 0 to 20. The rules are in the game's **How to play**.

> **A fan game.** Five Gamer Nights is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings and sound effects were made from scratch for this game, and the voices are the owner's own recordings.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/five-gamer-nights/ once it's added to the website (see `CLAUDE.md`).

## Voice lines

[`VOICE-SCRIPT.md`](VOICE-SCRIPT.md) lists every line the game looks for, with its file name, the phone call scripts, and how a new recording gets into the game.

## How the code is organized

The game is split into files by job. Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: colors (one per character), fonts, layout, the flashlight's glow |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `byLevel` |
| `js/config.js` | **The numbers to tweak**: power, timings, how hard each level is, and the voice filter |
| `js/data.js` | The rooms, the 5 characters, the story nights, the phone call subtitles and the challenges |
| `js/voices.js` | The voice recordings, packed as text by `tools/pack-voices` (never edit it by hand) |
| `js/sound.js` | Every sound effect (generated in code), and the voice player with its animatronic speaker filter |
| `js/art.js` | The ASCII pictures: rooms, the office and every character's drawings |
| `js/game.js` | The rules: what each character does, doors, power, the phone call, winning and losing |
| `js/render.js` | Draws the night onto the screen (never changes the rules) |
| `js/screens.js` | Switching screens, the title with its story nights, the custom night grid, the pause panel, the win and game over screens |
| `js/input.js` | Mouse and keyboard controls, including aiming the flashlight |
| `js/main.js` | The game loop and start-up |
| `voice/` | The original recordings |
| `tools/build.js` | Builds the public website copy in `dist/` |
| `tools/pack-voices.ps1` / `.js` | Packs `voice/` into `js/voices.js` |

The scripts are loaded in that order at the bottom of `index.html`, and **the order matters**: each file can use what the files above it made.

## Changing things

- **Make something easier or harder:** change its numbers in `js/config.js`. Most are written as `byLevel(level, at1, at20)`: the value at level 1 and the value at level 20.
- **Change a story night:** its levels are in `NIGHTS` in `js/data.js`, and its phone call's subtitles in `CALLS`.
- **Change how the voices sound:** `VOICE_FX` and `VOICE_STYLE` in `js/config.js`.
- **Add a challenge:** add a line to `PRESETS` in `js/data.js`, and a line of flavour text to `FLAVOR`.
- **Made a challenge harder?** Raise its `v` in `PRESETS` (for example `v: 1` to `v: 2`), so its ✓ has to be earned again. Only do this for the challenges your change actually affects.
