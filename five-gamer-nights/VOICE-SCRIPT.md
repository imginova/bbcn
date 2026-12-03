# Five Gamer Nights: voice script

Every voice line the game looks for, with the file name to save it under. Record on anything (phone or PC), in **mp3, m4a, wav or ogg**, and send the files over. They go in the `voice/` folder and get packed into the game (see "How a recording gets into the game" at the bottom).

You don't have to record everything. **A line that isn't recorded yet still works:** Freddy laughs with a made-up "ho-ho-ho", and a death just has no voice. There are no phone calls (you took them out: players know how this works).

Every recording plays through an **"old animatronic speaker" filter** (tinny, a bit crunchy, a little static). **The filter never changes your pitch or speed:** each line plays at exactly the pitch you sent it (you set that yourself, like Freddy at 4 semitones down). Each character's speaker is a bit different (`VOICE_STYLE` in `js/config.js`):

| Who | How their speaker sounds |
|---|---|
| Freddy | Extra crunch, and the speaker keeps his lowest notes |
| Bonnie | The plain speaker |
| Chica | A bit muffled |
| Foxy | The most broken speaker of the lot |
| The Puppet | Far away, with an echo |
| Toy Freddy, Toy Bonnie, Toy Chica | Newer speakers, a little crunchy |
| Cupcake.toy | A tiny desk-toy speaker |
| Funtime Freddy, Funtime Foxy | A showman's mic, with a little echo |
| Mangle | A torn-up radio, with static |
| Withered Bonnie | No face: a busted, muffled speaker |
| Endo-01 | No suit: a bare speaker, with static |

Tell Claude "more crunchy", "less echo" and so on, and it can change them.

## Already recorded (2026-12-01)

| File | What it is | Length |
|---|---|---|
| `fre_laugh.mp3` | Freddy's laugh as he moves (gets louder, and comes from his side, as he gets closer) | 3.6 s |
| `fre_kill1.mp3` | Freddy's death line | 3.0 s |
| `bon_kill1.mp3` | Bonnie's death line | 2.7 s |
| `chi_kill1.mp3` | Chica's death line | 5.5 s |
| `fox_kill1.mp3` | Foxy's death line | 5.3 s |
| `pup_kill1.mp3` | The Puppet's death line | 9.6 s |

Freddy's recordings were already lowered 4 semitones by you before sending; the game plays them as they are.

## Recorded for the salvage locations (2026-12-02)

| File | What it is (your original file) | Length |
|---|---|---|
| `tfr_kill1.mp3` | Toy Freddy's death line (`toyfreddykill1`) | 6.5 s |
| `tbo_kill1.mp3` | Toy Bonnie's death line (`toybonniekill1`) | |
| `tch_kill1.mp3` | Toy Chica's death line (`toychicakill1`) | 15.2 s |
| `mng_kill1.mp3` | Mangle's death line (`manglekill1`) | |
| `ffr_kill1.mp3` | Funtime Freddy's death line (`funtimefreddykill1`) | 8.6 s |
| `ffx_kill1.mp3` | Funtime Foxy's death line (`funtimefoxy1`) | 4.9 s |
| `wbo_kill1.mp3` | Withered Bonnie's death line (`witheredbonniekill1`) | |
| `end_kill1.mp3` | Endo-01's death line (`endo-01kill1`) | 5.1 s |
| `cpt_1.mp3` to `cpt_6.mp3` | Cupcake.toy's clips, played now and then through the night (`cupcake.toy`, `cupcake.toy1`, `cupcake.toy5`, `cupcake.toy6`, `cupcake`, `toy`) | 2.6 to 11.7 s |

**Still to record, if you like** (any `<id>_kill1.mp3` works): BB `bb`, Circus Baby `bab`, Ballora `bal`, Bonnet `bnt`, Withered Freddy `wfr`, Withered Foxy `wfx`, Golden Freddy `gfr`. Lolbit, Withered Chica and Cupcake.toy never get you, so they don't need one. **Funtime Freddy's in-night lines are captions for now** (on request): when you record them, Claude can play them alongside.

**Personalities:** the salvage text (`SALVAGE_TEXT` in `js/data.js`) was meant to come from what your kill lines say, but Claude can't listen to recordings (and the computer's speech recognition couldn't make them out). The texts are guesses for now: type out what each line says and Claude will rewrite them to match.

**More death lines:** add `fre_kill2.mp3`, `fre_kill3.mp3` and so on. When a character has more than one, the game picks one at random each time.

## How a recording gets into the game

1. Save it in `five-gamer-nights/voice/` with the exact name above (the ending, `.mp3` or `.m4a`, can be any of the four).
2. Pack the recordings into the game: in PowerShell, from the `five-gamer-nights` folder, run
   `powershell -ExecutionPolicy Bypass -File tools/pack-voices.ps1`
   (or `node tools/pack-voices.js` on a computer with Node.js). That rebuilds `js/voices.js`.
3. Reload the game.

Why the packing step? A page opened by double-clicking `index.html` isn't allowed to read other files from the disk, and the game has to read a recording's sound to send it through the speaker filter. A script file is always allowed to load, so the recordings ride along inside `js/voices.js` as text.
