# Five Gamer Nights: voice script

Every voice line the game looks for, with the file name to save it under. Record on anything (phone or PC), in **mp3, m4a, wav or ogg**, and send the files over. They go in the `voice/` folder and get packed into the game (see "How a recording gets into the game" at the bottom).

You don't have to record everything. **A line that isn't recorded yet still works:** a phone call shows as subtitles only, Freddy laughs with a made-up "ho-ho-ho", and a death just has no voice.

Every recording plays through an **"old animatronic speaker" filter** (tinny, a bit crunchy, a little static), so you can record in your normal voice. Each character's speaker is a bit different (`VOICE_STYLE` in `js/config.js`):

| Who | How their speaker sounds |
|---|---|
| Freddy | Deeper and slower, extra crunch |
| Bonnie | A zany, wavering voice |
| Chica | A bit wobbly and muffled |
| Foxy | The most broken speaker of the lot |
| The Puppet | Far away, with an echo |
| Phone calls | A phone line (thin, light static) |

Tell Claude "more crunchy", "less echo", "Freddy deeper" and so on, and it can change them.

## Already recorded (2026-12-01)

| File | What it is | Length |
|---|---|---|
| `fre_laugh.mp3` | Freddy's laugh as he moves (gets louder, and comes from his side, as he gets closer) | 3.6 s |
| `fre_kill1.mp3` | Freddy's death line | 3.0 s |
| `bon_kill1.mp3` | Bonnie's death line | 2.7 s |
| `chi_kill1.mp3` | Chica's death line | 5.5 s |
| `fox_kill1.mp3` | Foxy's death line | 5.3 s |
| `pup_kill1.mp3` | The Puppet's death line | 9.6 s |

The lengths are the raw recordings; Freddy's and the Puppet's play a little longer because their speakers are slowed down.

**More death lines:** add `fre_kill2.mp3`, `fre_kill3.mp3` and so on. When a character has more than one, the game picks one at random each time.

## Still to record: the phone calls

One call at the start of each story night. Say it however you like (ad-libs are fine). The subtitles are spread over your recording's length, so they still line up roughly even if you change some words. If you change a lot, tell Claude the new words so the subtitles match.

### `call_night1.mp3`: Night 1

> Hey hey! Welcome to your first night. Yeah, this building has been here since day one.
>
> The band still walks around at night. Totally normal. Probably a gamer thing.
>
> Bonnie likes the left door. Shut it and KEEP it shut until you hear him bonk off. He's stubborn.
>
> Chica goes for the right door... usually. Sometimes she cuts across to the left. Watch the cams.
>
> Oh, and the music box on CAM 7. Tap Wind now and then. Trust me on that one.
>
> Doors, cams and the flashlight all eat power, so don't go crazy. Good luck, gamer!

### `call_night2.mp3`: Night 2

> Hey, you made it! Night two. Easy mode is over.
>
> Foxy is awake now. He's in Pirate Cove, CAM 3. Shine your flashlight on the curtain to push him back.
>
> If he makes a run for it, slam the left door. He'll bang on it, and that costs power.
>
> Keep winding that music box. I can't stress that enough.
>
> Alright, I'm gonna go play some ranked. Later!

### `call_night3.mp3`: Night 3

> Night three! Okay, the big guy is up. Freddy.
>
> Listen for the laugh. It comes from the side he's heading to, and it gets louder as he gets closer.
>
> Here's the thing: the door doesn't stop him. It just slows him down. He WILL get in.
>
> When he's in the office, put the mask on and keep it on till he leaves. Don't ask me why that works.
>
> Anyway. GG, see you tomorrow. Hopefully.

### `call_night4.mp3`: Night 4

> Uh, hey. Night four. They've been really... active lately.
>
> Quick tips: Bonnie needs the door shut longer than you think. Chica fakes left. Foxy hates the light.
>
> And Freddy? Shut the door to buy time, then mask up. Don't panic.
>
> If I don't call tomorrow... it's probably just lag.

### `call_night5.mp3`: Night 5

> ...Hello? Hello hello? Final night.
>
> No tips tonight. You know the controls. You've got the skills.
>
> Just survive till six. For the high score.
>
> ...Is that a laugh I hear on my end? Uh. Gotta go!

## How a recording gets into the game

1. Save it in `five-gamer-nights/voice/` with the exact name above (the ending, `.mp3` or `.m4a`, can be any of the four).
2. Pack the recordings into the game: in PowerShell, from the `five-gamer-nights` folder, run
   `powershell -ExecutionPolicy Bypass -File tools/pack-voices.ps1`
   (or `node tools/pack-voices.js` on a computer with Node.js). That rebuilds `js/voices.js`.
3. Reload the game.

Why the packing step? A page opened by double-clicking `index.html` isn't allowed to read other files from the disk, and the game has to read a recording's sound to send it through the speaker filter. A script file is always allowed to load, so the recordings ride along inside `js/voices.js` as text.
