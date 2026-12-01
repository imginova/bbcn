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

**More death lines:** add `fre_kill2.mp3`, `fre_kill3.mp3` and so on. When a character has more than one, the game picks one at random each time.

## How a recording gets into the game

1. Save it in `five-gamer-nights/voice/` with the exact name above (the ending, `.mp3` or `.m4a`, can be any of the four).
2. Pack the recordings into the game: in PowerShell, from the `five-gamer-nights` folder, run
   `powershell -ExecutionPolicy Bypass -File tools/pack-voices.ps1`
   (or `node tools/pack-voices.js` on a computer with Node.js). That rebuilds `js/voices.js`.
3. Reload the game.

Why the packing step? A page opened by double-clicking `index.html` isn't allowed to read other files from the disk, and the game has to read a recording's sound to send it through the speaker filter. A script file is always allowed to load, so the recordings ride along inside `js/voices.js` as text.
