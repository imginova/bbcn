# Frednomalies: Sit & Survive

The second version of [Freddnomalees](../freddnomalees/README.md), a daytime fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser. This time there's no walking around: you stay at your desk all day. Watch the cameras and report anything wrong before the customers notice. The animatronics' **anomalees** have got out too: twisted copies that roam the building on their own. The ones after the customers you report; the ones after **you** you deal with yourself, with the doors, the doorway shocks and the goggles.

There will be five days and a custom night with characters of its own. **Monday and Tuesday are playable now** (Tuesday opens Pirate's Cove, with Foxy and BB); the owner is making the cast for the other days and for the custom night.

> **A fan game.** Frednomalies: Sit & Survive is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings and sounds were made from scratch.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/frednomalies-sit-survive/ once it's merged into `main`.
- The rules are in the game's **How to play** button.

## How the code is organized

The game is split into files by job. Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: colors (one per animatronic), fonts, layout, the green heat view |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `weightedPick` |
| `js/config.js` | **The numbers to tweak**: how long a shift is, power costs, goggle battery, strikes |
| `js/data.js` | The rooms, the cast and their anomalies, how each anomalee behaves, and the five days |
| `js/sound.js` | Every sound effect, made by code (there are no sound files) |
| `js/art.js` | The ASCII pictures: Freddy, Bonnie and Chica (normal and twisted), Bonnie's pieces, customers, tables, the camera rooms and your office |
| `js/game.js` | The rules: power, the doors and shocks, the goggles, the cameras and infrared, the PA, anomalies appearing and being reported, the anomalees moving around, the endings |
| `js/render.js` | Draws the shift on the screen every frame |
| `js/screens.js` | The title, the shift notes, pause, DEAD, FIRED and the 5 PM screen |
| `js/input.js` | The keyboard and mouse, and the keybinds (which key does what, changed on the Controls screen) |
| `js/main.js` | The game loop and starting up |
| `tools/build.js` | Turns the files into the public website (run by GitHub, not by you) |

The scripts load in that order (see the bottom of `index.html`), and they share their names with each other, so two files must never use the same name.
