# Object Show Simulator

Make your own object, then try to win a season of an object show. Every contestant is an everyday object (Pencil, Rock, Toaster, Rubber Duck...) drawn as one colored symbol. Each episode you make friends and enemies, play a mini-game challenge, and then a vote sends someone to the Recycle Bin. Last object standing wins.

## Playing it

- **On your computer:** double-click `index.html`.
- **Online:** https://imginova.github.io/bbcn/object-show/ (once it's merged), or the private Claude link in `CLAUDE.md`.

## How a season goes

1. **Your object:** name, symbol, color, personality, five stats (1-10), a strength (+2) and a weakness (-2), up to 3 traits (they decide who likes you at the start), a catchphrase and a bio.
2. **Season setup:** 12 to 50 contestants, every object for itself or teams that merge later, how many are up for elimination, the vote type, and rejoins.
3. **Each episode:** what happened off screen (injuries, pranks, fights, going viral...), gossip, confessionals, maybe someone coming up to you, then 3 social moves (say something from 8 kinds of lines, Ally, Drama, Campaign), then a mini-game, then the vote.
4. **Votes:** *vote to save* (fans matter), *contestant vote* (friendships, alliances and deals matter, and you vote too), *viewer vote to eliminate* (haters matter), *likes & dislikes* (most dislikes goes home, most likes wins a prize token). Viewers remember what happens, recent moments most. The host can switch the vote type before any vote.
5. **Tokens:** come first in a challenge to win a random token (Win, Immunity, Shield, Swap Vote, Double Vote, Spy Glass, Swap, Disband, Rejoin, Revenge), each used once.
6. **Teams:** a teams season starts with everyone walking to the team base they want, and the host sometimes shuffles the teams before the merge.
7. **Out?** The season fast-forwards until a rejoin, where you can win your way back (or use a Rejoin Token).

## The mini-games

| Name | Stat | What you do |
|---|---|---|
| Bullseye | Luck | Stop a moving marker in the zone |
| Spelling Bee | Speed | Type phrases faster than the others |
| Recall | Smarts | Repeat a growing list of arrows |
| Tower Climb | Strength | Mash to climb |
| Falling Junk | Speed | Dodge falling junk |
| King of the Platform | Strength | Shove everyone off a shrinking platform (2D) |
| Obstacle Course | Speed | Race to the finish, shoving people (2D) |
| Pop Quiz | Smarts | Five quick questions |
| Talent Show | Charm | Hit the notes to the beat |
| Hot Potato | Speed + Luck | Pass the potato before it blows up; you pick who gets it |
| Tug of War | Strength + Smarts | Three 1-on-1 duels; enemies pull harder, friends go easy |
| Dodgeball | Strength + Speed | Throw and dodge (2D); objects aim at their enemies |
| Three-Legged Race | Speed + Charm | Pick a partner and step in sync; friends are easier to sync with |
| ASCII Art Contest | Charm + Smarts | Draw to a theme on a little grid; judges score it |
| Slogan Writing | Charm + Smarts | Write a slogan for a silly product; judges score it |
| Cooking Contest | Smarts + Luck | Pick 4 ingredients and how to cook them; judges taste it |
| Fashion Show | Charm + Speed | Pick an outfit, then strike poses on the runway |
| Platform Race | Speed + Strength | Platformer: run and jump to the flag, bumping others |
| Climb the Tower | Strength + Speed | Platformer: jump up a tower; highest wins |
| Lava Rising | Speed + Smarts | Platformer: keep climbing above the rising lava |
| Coin Grab | Speed + Luck | Platformer: grab coins; bump others to knock theirs loose |
| Musical Chairs | Speed + Strength | Walk while the music plays, grab a chair when it stops (2D) |
| Tag | Speed + Smarts | Don't be IT! Least time as IT wins (2D) |
| Simon Says | Smarts + Charm | Only do it when Simon says |
| Guess the Number | Smarts + Luck | Three duels: find the secret number first |

In the games where contestants deal with each other, what they think of each other matters. In team mode, a team that gets along gets a team spirit bonus. In the creative ones, the host and two guest judges each have a taste, and a judge who likes you leans your way. Each episode's challenge is picked at random from all 25, never the same one twice in a row, and about 4 in 10 come with a **twist**: Speed Round, Mirror Mode, Blackout, Low Gravity, Ice or Double Prize.

## How the code is organized

Every file starts with a comment explaining its job.

| File | Its job |
|---|---|
| `index.html` | The page's structure: the screens, the forms and How to play |
| `style.css` | How it looks: the dark TV studio, the colors, the layout |
| `js/helpers.js` | Small tools: `$`, `store` (saving in the browser), random helpers |
| `js/config.js` | **The numbers to tweak** for balance |
| `js/data.js` | The stats, mini-games, personalities, the 134 objects, rivalries and word lists |
| `js/cast.js` | Making contestants, who likes whom at the start, computer scores |
| `js/season.js` | The rules of a season: episodes, social moves and dialogue, eliminations, rejoins, the finale |
| `js/drama.js` | What happens off screen: random events, confessionals, someone coming up to you |
| `js/viewers.js` | What the viewers remember (moments) and think of each object |
| `js/votes.js` | The four kinds of vote and how every voter decides |
| `js/tokens.js` | Tokens: winning them, using them, and how computer objects use theirs |
| `js/minigames.js` | The mini-game engine and seven of the games |
| `js/arena.js` | The two 2D games where you move and push |
| `js/interact.js` | The four challenges where contestants deal with each other directly |
| `js/creative.js` | The four creative challenges and their judges |
| `js/teamform.js` | Forming teams by walking to a team base |
| `js/platform.js` | The platformer engine (running, jumping, ledges) and the four platformers |
| `js/party.js` | Musical Chairs, Tag, Simon Says and Guess the Number |
| `js/screens.js` | Drawing every screen |
| `js/input.js` | Clicks, keys and touch buttons |
| `js/main.js` | Starts the game and runs the mini-game loop |
| `tools/build.js` | Builds the public website copy into `dist/` |
