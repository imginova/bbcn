# Pixel Brawl

An unofficial fan game: a Smash Bros-style platform fighter with hand-made pixel art. Not affiliated with Nintendo, SEGA, The Pokémon Company, Bandai Namco, jacknjellify, AnimationEpic, DiEM or raxdflipnote.

Pick a fighter, add 1 to 3 computer opponents, pick a stage, and knock everyone off the screen. Every hit raises the damage %, and the higher it is, the farther they fly.

## How to play it

Double-click `index.html` to open it in your browser. No installing needed. **How to play** on the title screen shows all the keys (move with WASD or the arrows, J attack, K special, L shield, I grab, Space jump; a gamepad works too).

## The fighters

Mario, Bandana Dee, Knuckles, Gliscor, Agumon, Pencil, Test Tube, Tan & Tanner, Giggle and the Gambling Guy. Each one has a home stage with its own music and a hazard, and a Final Smash you unlock by breaking a Smash Ball.

## The files, and what each one does

| File | Its job |
|---|---|
| `index.html` | What's on the page: the menus and the canvas the fight is drawn on |
| `style.css` | How the menus look |
| `js/helpers.js` | Tiny tools every other file uses |
| `js/config.js` | Numbers to tweak: knockback, shields, CPU levels, music volume |
| `js/sprites.js` | The pixel art system (a picture is rows of letters, one per pixel) |
| `js/sound.js` | Every sound and the stage music, made by the browser |
| `js/registry.js` | The list of fighters and stages, and **how to write a new one** |
| `js/fighters/*.js` | One file per fighter: its pixel art, stats and moves |
| `js/stages/*.js` | One file per stage: platforms, background, hazard and music |
| `js/physics.js` | Moving, landing on platforms, ledges |
| `js/combat.js` | Hits, knockback, shields, grabs, projectiles, the Smash Ball |
| `js/fighter.js` | What a fighter does each frame (walking, jumping, attacking...) |
| `js/ai.js` | The computer opponents |
| `js/input.js` | Keyboard and gamepad, and the menu buttons |
| `js/render.js` | Drawing the fight: the camera, fighters, effects, damage % |
| `js/screens.js` | The menus: title, fighter select, stage select, results |
| `js/main.js` | Starts the game and runs the fight 60 times a second |
| `tools/build.js` | Makes the website version (`node tools/build.js`) |

## Adding a fighter

Copy `js/fighters/mario.js` (it's the example, with comments), change it, and add a `<script>` line for it in `index.html` just before `js/physics.js`. The top of `js/registry.js` explains every part of a fighter and its moves. Do the same with `js/stages/mushroom.js` for its stage.
