# ASCII FNAF 1: Expanded

A fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser. It's the first game's pizzeria with **thirteen** characters in it: you sit in the office from 12 AM to 6 AM with two doors, a camera system with eleven cameras, a desk fan and a battery that drains whenever you use anything, while the office slowly heats up. There are **six nights**, with new characters joining (and a few leaving) each night, then a **custom night** where every character gets its own level from 0 to 20. The rules for each character are in the game's **How to play**.

It's the first of a series of expanded FNAF games, with its own saves.

> **A fan game.** ASCII FNAF 1: Expanded is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings, sounds and Phone Guy's lines were made from scratch for this game.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/ascii-fnaf-1-expanded/ (once it's merged into `main`)

## How the code is organized

The game is split into files by job, the same way as ASCII FNAF: Line 2 (whose code it started from). Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: the pizzeria colors, one color per character, fonts, layout |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `byLevel` |
| `js/config.js` | **The numbers to tweak**: power, heat, timings and how hard each level is |
| `js/data.js` | The cameras and how they join up, the 13 characters, the six nights, Phone Guy's calls, Cupcake's hiding places and the challenges |
| `js/sound.js` | Every sound effect, generated in code (there are no sound files) |
| `js/art.js` | The ASCII pictures: the halls (drawn by code), the rooms, the office and every character's drawings |
| `js/game.js` | The rules: what each character does, doors, power, heat, the fan, winning and losing |
| `js/render.js` | Draws the night onto the screen (never changes the rules) |
| `js/screens.js` | Switching screens, the list of nights, the custom night grid, the pause panel, the win and game over screens |
| `js/input.js` | Mouse and keyboard controls |
| `js/main.js` | The game loop and start-up |

The scripts are loaded in that order at the bottom of `index.html`, and **the order matters**: each file can use what the files above it made.

## Changing things

- **Make something easier or harder:** change its numbers in `js/config.js`. Many are written as `byLevel(level, at1, at20)`: the value at level 1 and the value at level 20.
- **Change who is on a night, or how hard:** edit `NIGHTS` in `js/data.js`. Each night is a list of levels by character, like `lv({ bon: 5, chi: 5, phg: 10 })`.
- **Add a challenge:** add a line to `PRESETS` in `js/data.js`, and a line of flavour text to `FLAVOR`.
- **Made a challenge harder?** Raise its `v` in `PRESETS` (for example `v: 1` to `v: 2`), so its ✓ has to be earned again. Only do this for the challenges your change actually affects.
