# Freddnomalees

A daytime fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser. It's the day shift at Freddy's and you're the **anomalee checker**. Twisted things live inside the animatronics and keep them running, and every so often one starts to come out. Watch the cameras from your desk, walk the restaurant in first person, and report what's wrong before the customers see it. If they do, you're fired. Some anomalees come hunting you instead: report them to their face, or shut yourself in the office.

The week has seven days, and each one opens more of the restaurant with more of the cast. **Monday and Tuesday are playable now**; the other days are coming.

> **A fan game.** Freddnomalees is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings, sounds and music were made from scratch for this game.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/freddnomalees/ once it's merged into `main`.
- The rules are in the game's **How to play** button.

## How the code is organized

The game is split into files by job. Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: colors (one per animatronic), fonts, layout, the goggles' green heat view |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `weightedPick` |
| `js/config.js` | **The numbers to tweak**: how long a shift is, walking speed, goggle battery, strikes, the phantom |
| `js/data.js` | The rooms, the cast (and how each one hunts you), the six kinds of anomalee, and the seven days of the week |
| `js/sound.js` | Every sound effect and the band's tune, made by code (there are no sound files) |
| `js/art.js` | The ASCII pictures: Freddy, Bonnie, Chica and Foxy (normal and twisted), customers, tables, the camera rooms, the "Only on camera" glitch |
| `js/walk.js` | The first-person view: the map of open rooms and the "ray caster" that draws it |
| `js/game.js` | The rules: walking, the goggles, the cameras and their room controls (speaker, lights off, lock the doors), the office door and flash, anomalees appearing, growing and hunting you, reporting, the endings |
| `js/render.js` | Draws the shift on the screen every frame |
| `js/screens.js` | The title, the shift notes, pause, DEAD, FIRED and the 6 PM screen |
| `js/input.js` | The keyboard and mouse |
| `js/main.js` | The game loop and starting up |
| `tools/build.js` | Turns the files into the public website (run by GitHub, not by you) |

The scripts load in that order (see the bottom of `index.html`), and they share their names with each other, so two files must never use the same name.
