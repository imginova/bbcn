# ASCII FNAF: Corn Maze

A fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser. It's the owner's own game: a security office in the middle of a **corn maze**, with **sixteen** characters plus Devil Freddy. You have two doors with a window by each, seven cameras that only cover part of the maze, a fan for the heat, a flashlight, and a Jack in the Box behind you. Like Frickbears, the office is wider than the screen: move the mouse to the edges to look along it, Shift turns you around, A and D work the doors, and you aim the flashlight with the mouse. Everything you use costs power and makes noise, and some of them follow the noise. There are **six nights**, with new characters joining each night, then a **custom night** where every character gets its own level from 0 to 20. The rules for each character are in the game's **How to play**.

It's the third game of the expanded FNAF series (after [ASCII FNAF 1: Expanded](../ascii-fnaf-1-expanded/) and [ASCII FNAF 2: Expanded](../ascii-fnaf-2-expanded/)), with its own saves.

> **A fan game.** ASCII FNAF: Corn Maze is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creators. The game is free and must stay free: no price, no ads, no donations. All the drawings and sounds were made from scratch for this game.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/ascii-fnaf-corn-maze/ (once it's merged into `main`)

## How the code is organized

The game is split into files by job, the same way as FNAF 2: Expanded (whose code it started from). Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: the colors, one color per character, fonts, layout, the maze map |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `byLevel` |
| `js/config.js` | **The numbers to tweak**: power, heat, noise, timings and how hard each level is |
| `js/data.js` | The maze and how its spots join up, which spots have cameras, the 16 characters and Devil Freddy, the six nights and the challenges |
| `js/sound.js` | Every sound effect, generated in code (there are no sound files) |
| `js/art.js` | The ASCII pictures: the maze cameras, the wide office (left wall, desk, right wall) and the back wall, and every character's drawings |
| `js/game.js` | The rules: what each character does, doors, turning, the flashlight, power, heat, noise, winning and losing |
| `js/render.js` | Draws the night onto the screen (never changes the rules) |
| `js/screens.js` | Switching screens, the list of nights, the custom night grid, the pause panel, the win and game over screens |
| `js/input.js` | Mouse and keyboard controls |
| `js/main.js` | The game loop and start-up |

The scripts are loaded in that order at the bottom of `index.html`, and **the order matters**: each file can use what the files above it made.

## Changing things

- **Make something easier or harder:** change its numbers in `js/config.js`. Many are written as `byLevel(level, at1, at20)`: the value at level 1 and the value at level 20.
- **Change who is on a night, or how hard:** edit `NIGHTS` in `js/data.js`. Each night is a list of levels by character, like `lv({ jib: 4, grf: 5, plb: 5 })`.
- **Change the maze:** `LINKS` in `js/data.js` says which spots join up; `ROOMS` says which spots have a camera.
- **Add a challenge:** add a line to `PRESETS` in `js/data.js`, and a line of flavour text to `FLAVOR`.
- **Made a challenge harder?** Raise its `v` in `PRESETS` (for example `v: 1` to `v: 2`), so its ✓ has to be earned again. Only do this for the challenges your change actually affects.
