/* =====================================================================
   challenges.js: the ready-made nights (challenges).

   Picking a challenge fills in every level (and SP switch). Survive to
   6 AM with EXACTLY a challenge's levels and SP switches and it gets a
   ✓, saved in the browser as clearKey(): its name plus its version
   ("Bears Attack 1 v1"). When a change makes a challenge harder, raise
   its `v`, and only that challenge's old ✓ stops counting.

   They follow Ultimate Custom Night's own challenge list: themed sets
   with numbered sequels that get harder (Bears Attack 1 / 2 / 3...),
   levels mostly 1, 5, 10 and 20, grouped by theme. Then more themed
   sets in the same style, the everyone-at-20 night, and last the
   SPECIAL challenges, which use level X (plays like 30) and the SP
   (supercharged) versions of characters.
   ===================================================================== */

// The same level for every id in a list: all(5, ['fre', 'bon']) is { fre: 5, bon: 5 }.
const all = (level, ids) => Object.fromEntries(ids.map(id => [id, level]));
const X = LEVEL_X;

// Every character's id, in custom night order, for the everyone-at-20 night (filled in at the bottom).
const PRESETS = [
  // (Every challenge with Funtime Foxy is v3: v2 when his shows started earlier, v3 when he was reworked
  // like ASCII FNAF 2's, both on 2026-12-23. Each made them harder, so their old ✓s stopped counting.)
  // (Also on 2026-12-23, every challenge with a vent or duct crawler, Rockstar Freddy (the heater is held
  // now) or Rockstar Bonnie (prices × 1.5) went up a version for the vent rework and the shop prices, and
  // so did every challenge that got one of the new characters: Withered Freddy, Phantom Foxy, Phantom
  // Puppet or Funtime Chica.)
  // (Then, on request, the new characters went into the sets they fit, the harder ones only in a set's
  // later challenges ("save harder characters that fit until later iterations"): Withered Freddy, who
  // makes no sound, joined Bears Attack 2 and 3 but left Door Duty 1 (he stays in Door Duty 2);
  // Funtime Chica, who never attacks, joined every Ladies Night and Party Time; Phantom Foxy joined Fox
  // Hunt X. Each one that got harder went up a version.)
  // (Then, on request (2026-12-23: "redo most custom night challenges with multiple versions with the idea
  // of being able to add characters in later versions if they seem too hard for the first"; the owner
  // added "all with numbered ones get rebuilt with the idea that not everyone has to be there from the
  // start"), every NUMBERED set was rebuilt: its first challenge has only the easier characters that fit
  // the theme, and each later one raises the levels and brings in harder ones. One-off challenges, the
  // max night and the special challenges stayed as they were. Every challenge whose lineup changed went
  // up a version; ones that came out the same (Chaos 3, Party Time 3, Pizza Party 3 and each set's
  // last one from Toy Box on) kept theirs.)
  // (When every shop price went up 1.5 times again, the challenges with Rockstar Bonnie, whose guitar
  // got dearer, and the max night went up a version.)
  // (When the audio lure was made like Frickbears 3's, BB got harder to lure and JJ was reworked, so every
  // challenge with BB or JJ, and the max night, went up a version.)
  // (Then the lure was reworked to stay on until it's moved, with a weaker tug and hold, so every challenge
  // with a duct crawler (Toy Bonnie, Toy Chica, BB, JJ, Happy Frog), and the max night, went up again.)
  // (Six new characters came in on request, 2026-12-26: Bidybab, Nightmarionne, Nedd Bear, Rockstar Foxy,
  // Vanny and the Roller Foods. The owner chose "fit them into sets", so they joined the sets they fit,
  // harder ones only in later numbers, and each of those went up a version: Click Frenzy 1 and 2 (Bidybab;
  // SP5 Roller Foods, the Fries, in 2), Door Duty 2 (SP1 Roller Foods, the Cupcake), Nightmares Attack
  // (Nightmarionne), Creepy Crawlies 2 (Nedd Bear), Pizza Party 2 and 3 (the Roller Foods; Rockstar Foxy in
  // 3), Mask Up 2 (Vanny), Fox Hunt X (Rockstar Foxy), Copy Everything (the Roller Foods can't be copied)
  // and the max night. The challenges the owner had already beaten were left alone.)
  // (Then the Fried Chicken was made to creep all the time, at half your average pointer speed, so the
  // challenges where it can turn up (the Roller Foods without SP: Pizza Party 2 and 3, Copy Everything
  // and the max night) went up again.)
  // (Jack-O Chica got an invisible timer per visit, 2026-12-25: every challenge with her, and the max
  // night, went up a version.)
  // (Then the vent snare was removed and the vent door sends Mangle back: every challenge with Mangle,
  // and the max night, went up a version.)
  // ===== Ultimate Custom Night's sets (rebuilt so characters join as the numbers go up) =====
  // Bears: Freddy, Phantom Freddy, Rockstar Freddy, Helpy and Withered Freddy first; Toy, Glamrock,
  // Shadow, Funtime and Nightmare Freddy next; Golden and Molten Freddy last.
  { name: 'Bears Attack 1', v: 3, levels: { fre: 5, pfr: 5, rfr: 5, hlp: 5, wfr: 1, tfr: 1 } },
  { name: 'Bears Attack 2', v: 4, levels: { fre: 10, pfr: 10, rfr: 10, hlp: 10, wfr: 5, tfr: 5, gfr: 5, sfr: 5, ffr: 5, nfr: 5 } },
  { name: 'Bears Attack 3', v: 4, levels: { fre: 20, pfr: 15, rfr: 10, hlp: 15, wfr: 15, tfr: 10, gfr: 10, sfr: 10, ffr: 10, nfr: 15, gol: 15, mol: 15 } },
  // Attention: the phone, the music box, Lolbit, Orville, BB, JJ, Helpy, Candy Cadet and Ballora first;
  // Funtime Foxy and Music Man join in the second; Nightmare BB and the Phantom Puppet in the third.
  // (Candy Cadet and Ballora moved into the first on request, 2026-12-23, "because there is very little
  // that can kill", and the Puppet went up to 10.)
  // (On request, 2026-12-24: "make pay attention 2 pay attention 3 and make a pay attention 2 that is an
  // in between". The new Pay Attention 2 is v8, above every old Pay Attention 2 version, so no old ✓
  // counts for it. Pay Attention 3 is the old Pay Attention 2 exactly, so `was` lets its old ✓ and marks
  // count for it: see presetKeys below.)
  { name: 'Pay Attention 1', v: 8, levels: { pho: 10, pup: 10, lol: 5, orv: 5, bb: 5, jj: 5, hlp: 5, cad: 5, bal: 5 } },
  { name: 'Pay Attention 2', v: 9, levels: { pho: 15, pup: 10, lol: 10, orv: 8, bb: 10, jj: 10, hlp: 10, cad: 8, bal: 10, ffx: 5, mus: 10, rlf: 10 } },
  // (2026-12-26, on request: the Roller Foods joined Pay Attention 2 at 10 (v9) and 3 at 20 (v2), not 1, which
  // the owner had beaten. Pay Attention 3 lost its `was`, since the old Pay Attention 2 v7 ✓ was for the
  // easier lineup; that saved ✓ itself stays saved.)
  { name: 'Pay Attention 3', v: 2, levels: { pho: 20, pup: 10, lol: 20, orv: 10, bb: 20, jj: 20, hlp: 20, cad: 10, bal: 20, ffx: 10, mus: 20, nbb: 20, ppu: 10, rlf: 20 } },
  // The ladies: Chica, Toy Chica, Funtime Chica, 8-bit Baby, Phantom Chica and JJ first; Mangle, Circus
  // Baby, Ballora and Jack-O Chica next; Happy Frog, Bonnet, Jackie (and Funtime Foxy) last.
  // (Vanny joined 2 at 5 and 3 at 10 on request, 2026-12-26; not 1, which the owner had beaten. v10.)
  { name: 'Ladies Night 1', v: 6, levels: { chi: 5, tch: 5, fch: 5, b8b: 5, pch: 5, jj: 1 } },
  { name: 'Ladies Night 2', v: 10, levels: { chi: 10, tch: 10, fch: 10, b8b: 10, pch: 5, jj: 5, man: 5, cbb: 5, bal: 5, joc: 5, van: 5 } },
  { name: 'Ladies Night 3', v: 10, levels: { chi: 15, tch: 20, fch: 10, b8b: 20, pch: 10, jj: 10, man: 10, cbb: 10, bal: 10, joc: 15, frg: 15, bnt: 10, jac: 10, ffx: 10, van: 10 } },
  // The crawlers: Toy Bonnie, Toy Chica, Springtrap, BB and JJ first; Mangle, Happy Frog and Molten Freddy
  // in the second.
  { name: 'Creepy Crawlies 1', v: 5, levels: { tbo: 10, tch: 10, spr: 10, bb: 5, jj: 5 } },
  { name: 'Creepy Crawlies 2', v: 7, levels: { tbo: 20, tch: 20, spr: 20, bb: 15, jj: 15, man: 20, frg: 15, mol: 20, ned: 15 } },
  { name: 'Nightmares Attack', v: 4, levels: all(20, ['wbn', 'gol', 'nfr', 'nfx', 'job', 'joc', 'nbb', 'mus', 'mol', 'sfr', 'sbn', 'cry', 'nma']) },
  { name: 'Springtrapped', v: 4, levels: { jj: 20, spr: 20, pfr: 20, pch: 20, cry: 10, sfr: 10, sbn: 10, mol: 20, pup: 10, en1: 10, pfx: 10, ppu: 10 } },
  { name: 'Old Friends', v: 5, levels: all(20, ['fre', 'bon', 'chi', 'fox', 'tfr', 'tbo', 'tch', 'man', 'bb', 'pup', 'spr', 'cbb', 'pho']) },
  // A bit of everything: 12 easy ones (and a lot of Circus Baby), then 24, then the 32 of Chaos 3.
  { name: 'Chaos 1', v: 4, levels: { fre: 5, chi: 5, pho: 5, pup: 5, tbo: 5, wbn: 5, pfr: 5, orv: 5, rfr: 5, hlp: 5, b8b: 5, cbb: 15 } },
  { name: 'Chaos 2', v: 4, levels: { fre: 10, chi: 10, pho: 10, pup: 10, tbo: 10, wbn: 10, pfr: 10, orv: 10, rfr: 10, hlp: 10, b8b: 10, cbb: 15, tch: 5, gol: 5, pch: 5, nfr: 5, ffr: 5, frg: 5, cad: 5, lem: 5, fru: 5, gfr: 5, sun: 5, en1: 5 } },
  { name: 'Chaos 3', v: 6, levels: { bon: 20, fox: 20, tbo: 5, tch: 5, man: 5, bb: 5, jj: 5, wbn: 20, pfr: 20, pch: 20, nfr: 20, nfx: 20, nbb: 20, job: 20, cbb: 20, bal: 20, hlp: 20, frg: 10, orv: 20, rfr: 10, rsb: 20, mus: 20, cad: 20, lem: 20, fru: 20, mol: 20, fen: 10, b8b: 20, gfr: 20, sun: 20, en1: 20, pho: 20 } },

  // ===== more sets in the same style (also rebuilt: the first of each has the easier ones) =====
  { name: 'Party Time 1', v: 5, levels: all(5, ['fch', 'lol', 'cbb', 'bal']) },
  { name: 'Party Time 2', v: 5, levels: all(10, ['fch', 'lol', 'cbb', 'bal', 'ffr', 'ffx']) },
  { name: 'Party Time 3', v: 4, levels: all(20, ['cbb', 'bal', 'ffr', 'ffx', 'bnt', 'lol', 'fch']) },
  { name: 'Pizza Party 1', v: 4, levels: all(5, ['rfr', 'hlp', 'orv', 'fch', 'rsb']) },
  { name: 'Pizza Party 2', v: 7, levels: { ...all(10, ['rfr', 'hlp', 'orv', 'fch', 'rsb', 'lem', 'fru', 'cad']), frg: 5, rlf: 5 } },
  { name: 'Pizza Party 3', v: 6, levels: { ...all(20, ['frg', 'orv', 'rfr', 'rsb', 'mus', 'hlp', 'lem', 'fru', 'cad', 'mol', 'fch', 'rfx']), rlf: 10 } },
  { name: 'Toy Box 1', v: 4, levels: all(5, ['tfr', 'tbo', 'tch', 'pup']) },
  { name: 'Toy Box 2', v: 5, levels: all(15, ['tfr', 'tbo', 'tch', 'man', 'bb', 'jj', 'pup', 'jac']) },
  { name: 'Door Duty 1', v: 3, levels: all(8, ['fre', 'bon', 'chi', 'fox', 'wfr']) },
  { name: 'Door Duty 2', v: 3, sp: ['rlf:1'], levels: all(18, ['fre', 'bon', 'chi', 'fox', 'nfx', 'bal', 'ffr', 'mus', 'cad', 'wfr', 'rlf']) },
  { name: 'Mask Up 1', v: 5, levels: { wbn: 10, bb: 10, jj: 10, job: 5 } },
  { name: 'Mask Up 2', v: 5, levels: all(20, ['gol', 'wbn', 'bb', 'jj', 'job', 'van']) },
  { name: 'Lights On 1', v: 5, levels: all(8, ['pfr', 'pfx', 'joc', 'sbn']) },
  { name: 'Lights On 2', v: 3, levels: all(16, ['sfr', 'sbn', 'pfr', 'nfr', 'nfx', 'joc', 'nbb', 'sun', 'pfx']) },
  { name: 'Click Frenzy 1', v: 3, levels: { ...all(8, ['chi', 'tfr', 'orv', 'b8b', 'hlp']), bid: 5 } },
  { name: 'Click Frenzy 2', v: 2, sp: ['rlf:5'], levels: { ...all(16, ['chi', 'tfr', 'pch', 'cry', 'bnt', 'orv', 'hlp', 'b8b']), bid: 10, rlf: 10 } },
  { name: 'Heat Wave 1', v: 3, levels: all(8, ['bon', 'rfr', 'fen', 'pfr']) },
  { name: 'Heat Wave 2', v: 3, levels: all(18, ['bon', 'tbo', 'tch', 'pfr', 'job', 'frg', 'rfr', 'fen']) },
  { name: 'Mimic\'s Workshop 1', v: 2, levels: all(5, ['gfr', 'en1', 'jac']) },
  { name: 'Mimic\'s Workshop 2', levels: all(15, ['gfr', 'sun', 'en1', 'jac', 'mim']) },
  // Added with Withered Freddy, Phantom Foxy, Phantom Puppet and Funtime Chica (2026-12-23).
  // (v3, 2026-12-26: the owner noticed nobody in Ghost Story 1 could kill you, since the phantoms only break
  // things and Shadow Bonnie only darkens. Shadow Freddy, the ghost who does get you, joined at 6.)
  { name: 'Ghost Story 1', v: 3, levels: all(6, ['pfr', 'pfx', 'sbn', 'sfr']) },
  { name: 'Ghost Story 2', levels: all(16, ['pfr', 'pch', 'pfx', 'ppu', 'sfr', 'sbn']) },
  { name: 'Withered Away', levels: { wfr: 15, wbn: 15, fox: 10, gol: 10 } },
  { name: 'Price Hike', v: 2, levels: { fch: 20, rsb: 5, tfr: 5, orv: 5 } },
  // The max: everyone at 20 (like UCN's 50/20). Its name follows the roster size (see the bottom).
  { name: '48/20', v: 11, max: true, levels: {} },

  // ===== special challenges: level X and SP versions =====
  // The owner's own challenge: the Mimic at X with Jackie at 10, and four easy characters at 1 for it to copy.
  { name: 'Mimic Buffet', v: 3, special: true, levels: { mim: X, jac: 10, bon: 1, fre: 1, pho: 1, man: 1 } },
  { name: 'All You Can Eat', v: 4, special: true, levels: { mim: X, fre: 5, bon: 5, chi: 5, fox: 5, tbo: 5, tch: 5, man: 5, spr: 5, cbb: 5, en1: 5, jac: 10, pho: 5 } },
  { name: 'Golden Hour', special: true, levels: { gol: X, wbn: X } },
  // (v6, on request, 2026-12-26: every fox at X, not only Foxy.)
  { name: 'Fox Hunt X', v: 6, special: true, levels: all(X, ['fox', 'nfx', 'ffx', 'pfx', 'rfx']) },
  { name: 'X Marks the Spot', special: true, levels: { fre: X, bon: X, chi: X, fox: X } },
  // Small groups, every one at X (on request, 2026-12-26: "make a few more small selections of characters all
  // at X"). Bot, 10 nights each (average / beginner): Rock Out X 9/2 (Rockstar Bonnie's guitar is dear at X),
  // Click Click X 9/3 (Bidybab), Vent Crawl X 8/4 (Nedd Bear), Ghost Hour X 10/8, Toy Chest X, Nightmare X and
  // Circus X 10/10. Fox Hunt X with every fox at X: 10/5.
  { name: 'Rock Out X', special: true, levels: all(X, ['rfr', 'rsb', 'rfx']) },
  { name: 'Click Click X', special: true, levels: all(X, ['chi', 'bid', 'hlp']) },
  { name: 'Vent Crawl X', special: true, levels: all(X, ['spr', 'man', 'ned']) },
  { name: 'Toy Chest X', special: true, levels: all(X, ['tfr', 'tbo', 'tch', 'bb']) },
  { name: 'Nightmare X', special: true, levels: all(X, ['nfr', 'nfx', 'nbb', 'job']) },
  { name: 'Ghost Hour X', special: true, levels: all(X, ['sfr', 'sbn', 'pfx', 'pfr']) },
  { name: 'Circus X', special: true, levels: all(X, ['cbb', 'bal', 'lol', 'ffr']) },
  // More themed groups at X (on request, 2026-12-26: "a few more themed X's"): every Bonnie, every Chica,
  // every Freddy, the puppets, and the duct crawlers. Bot, 10 nights (average / beginner): 10/10 each, except Duct
  // Crawl X 2/2, nearly all Happy Frog (the bot is poor with the lure; the owner finds him very easy).
  { name: 'Bunny Hop X', special: true, levels: all(X, ['bon', 'tbo', 'wbn', 'job']) },
  { name: 'Chica Party X', special: true, levels: all(X, ['chi', 'tch', 'fch', 'joc']) },
  { name: 'Freddy Family X', special: true, levels: all(X, ['fre', 'tfr', 'wfr', 'nfr']) },
  { name: 'Puppet Show X', special: true, levels: all(X, ['pup', 'ppu', 'nma']) },
  { name: 'Duct Crawl X', special: true, levels: all(X, ['tbo', 'tch', 'bb', 'jj', 'frg']) },
  { name: 'Silent Night', special: true, sp: ['bal'], levels: { bal: 10, pho: 10, ffr: 10, cad: 10, sun: 10, tfr: 10, lem: 10, fru: 10, orv: 10 } },
  { name: 'LOL Overload', special: true, sp: ['lol'], levels: { lol: 10, fre: 5, chi: 5, pup: 5 } },
  { name: 'Endo Vision', special: true, sp: ['en1'], levels: { en1: 10, fre: 10, bon: 10, chi: 10, cbb: 10, gfr: 10 } },
  // (Shadow Realm used SP Shadow Freddy until his SP was removed, 2026-12-25: now it's SP Shadow Bonnie's all-night
  // blackout, and Shadow Freddy, who never comes in the dark, left the lineup. That left nobody who could
  // kill you, so on 2026-12-26 Nightmare Freddy joined at 10: his Freddles need the flashlight, which is all
  // you can see by in the dark. v4.)
  { name: 'Shadow Realm', v: 4, special: true, sp: ['sbn'], levels: { sbn: 20, pfr: 10, pch: 10, ppu: 10, nfr: 10 } },
  // (Boop Marathon went to v2 when SP Bonnet started running at 12 AM, 2026-12-25.)
  // (Then, on request, "add a few more threats": first Chica, Orville and Lolbit at 5, more things to
  // click (v3, published from another session), then also camera characters that pull you onto the
  // monitor while she keeps running: the Puppet, Foxy and Golden Freddy at 5. The owner chose both
  // together: v4. Bot: 8/12 average, 0/12 beginner, who can't get to the cameras and back in time.)
  // (v5: Endo-01 and Circus Baby at 3 too, the two camera characters that were tested for v4 but left out
  // without saying so; at 5 the bot won 3 of 12, at 3: 6 of 12 average, 0 of 12 beginner.)
  { name: 'Boop Marathon', v: 5, special: true, sp: ['bnt'], levels: { bnt: 10, hlp: 10, cry: 5, chi: 5, orv: 5, lol: 5, pup: 5, fox: 5, gol: 5, en1: 3, cbb: 3 } },
  { name: 'Who Turned Off the Lights?', v: 4, special: true, sp: ['bb'], levels: { bb: 10, fre: 10, bon: 10, chi: 10, fox: 10, gol: 10, tfr: 10, pup: 10 } },
  { name: 'Pay Up', v: 3, special: true, sp: ['tfr'], levels: { tfr: 10, rsb: 1, orv: 10, lem: 5, fru: 5 } },
  { name: 'Mimic Madness', special: true, sp: ['lol'], levels: { mim: X, lol: 10, jac: 10 } },
  // The new SP versions (2026-12-25), one special challenge each.
  { name: 'Lights Out', special: true, sp: ['sbn'], levels: { sbn: 10, fre: 10, chi: 10, pfr: 10, pfx: 10, ppu: 10 } },
  // Baby Steps has someone who needs each system SP 8-bit Baby can sit on (on request, 2026-12-25: "at least
  // one character that requires each system"; it was the four FNAF 1 door walkers and the Puppet, v1):
  // Freddy the doors, Phantom Freddy the flashlight, the Puppet the sound system, Endo-01 the cameras,
  // Springtrap the vent controls, Rockstar Freddy the heater, the Flamethrower Endo the fan.
  // (Springtrap is at 5: at 10 he often reached the vent door while she sat on the vent controls, with
  // nothing you could do; the bot won 4 of 10. At 5: 10 of 10, and 6 of 10 for the beginner bot.)
  { name: 'Baby Steps', v: 2, special: true, sp: ['b8b'], levels: { b8b: 10, fre: 10, pfr: 10, pup: 10, en1: 10, spr: 5, rfr: 10, fen: 10 } },
  // (Copy Everything is SP Mimic with EVERY character the Mimic usually can't copy (mimic: false), on
  // request, 2026-12-25: it had six of them at first, so it went up a version. Written out on purpose:
  // when a new non-mimic character comes in, add it here and raise `v`.)
  { name: 'Copy Everything', v: 4, special: true, sp: ['mim'], levels: { mim: 10, ...all(5, ['pup', 'sbn', 'pfr', 'pch', 'pfx', 'ppu', 'cry', 'nfx', 'job', 'nbb', 'b8b', 'gfr', 'rsb', 'hlp', 'lem', 'fru', 'cad', 'fch', 'ffr', 'ffx', 'lol', 'rlf']) } },
  { name: 'Price Gouging', special: true, sp: ['fch'], levels: { fch: 10, rsb: 5, tfr: 10, orv: 5 } },
  // SP7 Roller Foods (all six foods at once, all night), on request, 2026-12-26. Bot with its pointer, 10 nights
  // (average / beginner): Food Fight 6/6, Order Up 7/4, Junk Food X 2/0 (the Soda, the Burger and the Fries).
  { name: 'Food Fight', special: true, sp: ['rlf:7'], levels: { rlf: 10 } },
  { name: 'Order Up', special: true, sp: ['rlf:7'], levels: { rlf: 15, lem: 10, fru: 10, orv: 5 } },
  { name: 'Junk Food X', special: true, sp: ['rlf:7'], levels: { rlf: X } },
];
// The max night: everyone at 20, named after how many there are ("48/20").
const MAX_PRESET = PRESETS.find(p => p.max);
for (const c of CHARS) MAX_PRESET.levels[c.id] = MAX_LEVEL;
MAX_PRESET.name = `${CHARS.length}/20`;

// One line of flavour text per challenge, shown when it's picked.
const FLAVOR = {
  'Bears Attack 1': 'Every bear in the building wants a word with you. Most of them are taking it easy.',
  'Bears Attack 2': 'The bears are getting impatient.',
  'Bears Attack 3': 'Every bear, at once, all night.',
  'Pay Attention 1': 'Phones, music boxes, cards and giggling babies. Don\'t look away.',
  // (The cymbals moved to Pay Attention 2 with Music Man when the sets were rebuilt.)
  'Pay Attention 2': 'More to watch, more to hear, and a fox who keeps to a schedule.',
  'Pay Attention 3': 'Everything needs you right now.',
  'Ladies Night 1': 'A quiet night with the girls. Mostly quiet.',
  'Ladies Night 2': 'The ladies are a little less patient tonight.',
  'Ladies Night 3': 'The ladies (and one fox who invited himself) at full strength.',
  'Creepy Crawlies 1': 'Something is moving in the vents. Several somethings.',
  'Creepy Crawlies 2': 'The vents and the ducts are packed.',
  'Nightmares Attack': 'Bad dreams, all of them at 20.',
  'Springtrapped': 'Ghosts, shadows and the one who never stays dead.',
  'Old Friends': 'The ones who started it all, all at 20.',
  'Chaos 1': 'A little of everything, and a lot of Circus Baby.',
  'Chaos 2': 'More of everything.',
  'Chaos 3': 'Thirty-two of them. Good luck.',
  'Party Time 1': 'Welcome to Circus Baby\'s Entertainment and Rental.',
  'Party Time 2': 'The Funtimes want to play.',
  'Party Time 3': 'The party never stops.',
  'Pizza Party 1': 'Your new pizzeria opened with some secondhand attractions.',
  'Pizza Party 2': 'The salvage was a bad idea.',
  'Pizza Party 3': 'Every attraction, every order, every cymbal.',
  'Toy Box 1': 'Shiny new toys, fresh out of the box.',
  'Toy Box 2': 'The toys don\'t want to go back in the box.',
  'Door Duty 1': 'Everyone wants to come in through a door. Keep your hands on the buttons.',
  'Door Duty 2': 'The doors are all you\'ve got.',
  'Mask Up 1': 'Keep the mask close.',
  'Mask Up 2': 'Better keep it on your face.',
  'Lights On 1': 'Everyone who hates the light. Use it.',
  'Lights On 2': 'Don\'t let go of the flashlight.',
  'Click Frenzy 1': 'Cupcakes, cards, cake and a lot of clicking.',
  'Click Frenzy 2': 'Your mouse hand will be sore.',
  'Heat Wave 1': 'It\'s getting warm in here.',
  'Heat Wave 2': 'Keep that fan running.',
  'Mimic\'s Workshop 1': 'Murray\'s workshop, after hours.',
  'Mimic\'s Workshop 2': 'Something in the workshop learned every voice.',
  'Ghost Story 1': 'The place burned down years ago. Some of the staff never left.',
  'Ghost Story 2': 'Don\'t look at the cameras too long. Don\'t look away from the desk too long.',
  'Withered Away': 'The old ones, back from the parts room. Watch the halls: one of them never makes a sound.',
  'Price Hike': 'Funtime Chica runs the shop tonight, and everyone wants paying.',
  'Mimic Buffet': 'The Mimic is hungry, and the buffet is open. Level X: it plays like level 30.',
  'All You Can Eat': 'A dozen easy dishes for the Mimic to copy. It never gets full.',
  'Golden Hour': 'Two of them at level X. Keep that mask in your hand.',
  'Fox Hunt X': 'Every fox is out, and every one of them is at level X.',
  'X Marks the Spot': 'The original four, every one of them at level X.',
  'Rock Out X': 'The Rockstars, all at X. Keep your coins and your memory sharp.',
  'Click Click X': 'Chica, a Bidybab and Helpy at X. Your mouse hand will not forgive you.',
  'Vent Crawl X': 'Three in the right vent at X, and the door only stops two of them.',
  'Toy Chest X': 'The toys, all at X.',
  'Nightmare X': 'Four nightmares at X. Keep the flashlight close.',
  'Ghost Hour X': 'Every ghost at X. Some of them only break things. One of them does not.',
  'Circus X': 'The circus is in town, and every act is at level X.',
  'Bunny Hop X': 'Every Bonnie, every one at X.',
  'Chica Party X': 'Every Chica, every one at X. Somebody brought cupcakes.',
  'Freddy Family X': 'Four Freddys at X. It runs in the family.',
  'Puppet Show X': 'The puppets, all at X. Keep the music playing, and do not stare.',
  'Duct Crawl X': 'Everyone in the left ducts, at X. The lure will be busy.',
  'Food Fight': 'All six Roller Foods at once, all night.',
  'Order Up': 'All six Roller Foods, and the clowns want drinks too.',
  'Junk Food X': 'All six Roller Foods at once, at level X.',
  'Silent Night': 'SP Ballora: every sound is off. Read the captions and watch closely.',
  'LOL Overload': 'SP Lolbit: every hour, three more show up. LOL.',
  'Endo Vision': 'SP Endo-01: everyone on the cameras looks the same.',
  'Shadow Realm': 'SP Shadow Bonnie: the lights went out at midnight and they are not coming back.',
  'Boop Marathon': 'SP Bonnet never stops running, and the cameras still need you.',
  'Who Turned Off the Lights?': 'SP BB took your flashlight for the whole night. Luckily, nobody here needs it. Probably.',
  'Pay Up': 'SP Toy Freddy wants more every hour, and Rockstar Bonnie still wants his guitar.',
  'Mimic Madness': 'The Mimic at X, and Lolbit keeps inviting more people for it to copy.',
  'Lights Out': 'SP Shadow Bonnie keeps it dark all night. Keep your flashlight close.',
  'Baby Steps': 'SP 8-bit Baby hops from system to system, and she won\'t let you move her.',
  'Copy Everything': 'SP Mimic copies anyone, even the ones that make no sense.',
  'Price Gouging': 'SP Funtime Chica runs the shop all night, and everyone wants paying.',
};
FLAVOR[MAX_PRESET.name] = 'Everyone. Everything. Level 20.';

// The ✓ key: the name plus the version.
const clearKey = p => `${p.name} v${p.v || 1}`;
// Every key a challenge's ✓ (and marks) can be saved under: its own, plus any in `was`, the keys of a
// challenge it IS but under an old name (Pay Attention 3 was "Pay Attention 2 v7"). Nothing saved is
// renamed or removed: an old key simply counts for the new challenge too.
const presetKeys = p => [clearKey(p), ...(p.was || [])];
// The points a challenge is worth: its levels added up (X counts as 30; SP versions add nothing).
const presetPoints = p => Object.values(p.levels).reduce((sum, lv) => sum + lv, 0);
// A challenge's SP switches as { id: true }, or { id: 3 } for a numbered SP version: its `sp` list
// names them, "rlf:3" for SP3 of a character with several (Roller Foods).
function presetSp(p) {
  const out = {};
  for (const s of p.sp || []) { const [id, n] = s.split(':'); out[id] = n ? Number(n) : true; }
  return out;
}
// The challenge the current levels (and SP switches) match exactly, or null.
function matchingPreset() {
  return PRESETS.find(p => CHARS.every(c => levels[c.id] === (p.levels[c.id] || 0)) &&
    CHARS.every(c => levels[c.id] === 0 || !c.sp || (spPicked[c.id] || false) === (presetSp(p)[c.id] || false))) || null;
}
