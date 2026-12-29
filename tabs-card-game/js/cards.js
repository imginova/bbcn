/* =====================================================================
   cards.js: every card in the Gone Foul set.

   The set is the owner's design (see GONE_FOUL.md). Cards marked
   `added: true` are real TABS units Claude added on request; their
   numbers are suggestions.

   Each card is an object with:
     name, rarity   (common, uncommon, rare, epic, legendary, token)
     type           unit      goes on the board
                    planning  used right away during planning
                    battle    bought in planning, played during battle
     cost           coins to play it
   and for units:
     hp, atk        health and attack damage
     spd            tiles it may move per turn (1.5 alternates 1 and 2)
     range          how far it can hit (1 = next to it, diagonals count)
     dmg            damage type: blunt, sharp, arrow or above
     shield         true = a shield that never breaks; a number = a
                    shield with that many points that can break
     w, h           size in tiles (wide, tall); 1 x 1 if left out
     tag            the short label drawn on the board
     text           what the card says it does
     ability        the numbers inside its special ability, like
                    { gain: 1000 } for Bank Robbers' coins. Change them
                    here (and the text) to tune a card; rules.js reads them.

   Special abilities are written as rules in rules.js, found by the
   card's id (the key in CARDS, like 'chicken_man').
   ===================================================================== */

const CARDS = {
  // ---------- Common ----------
  peasant:   { name: 'Peasant', rarity: 'common', type: 'unit', cost: 30, hp: 5, atk: 3, spd: 1, range: 1, dmg: 'blunt', tag: 'Pea' },
  squire:    { name: 'Squire', rarity: 'common', type: 'unit', cost: 100, hp: 10, atk: 8, spd: 1, range: 1, dmg: 'sharp', tag: 'Squ' },
  poacher:   { name: 'Poacher', rarity: 'common', type: 'unit', cost: 125, hp: 6, atk: 4, spd: 1.5, range: 3, dmg: 'arrow', tag: 'Poa',
               text: 'If it gets a kill, it can attack again.' },
  protector: { name: 'Protector', rarity: 'common', type: 'unit', cost: 50, hp: 5, atk: 5, spd: 1, range: 1, dmg: 'blunt', shield: 20, tag: 'Pro',
               text: 'Its 20-point shield is the only one that can break.' },
  harvest:   { name: 'Harvest', rarity: 'common', type: 'planning', cost: 0, text: 'Draw 2 cards.' },
  bank_heist:{ name: 'Bank Heist', rarity: 'common', type: 'planning', cost: 0, text: 'Gain 250 coins.' },
  halfling:  { name: 'Halfling', rarity: 'common', type: 'unit', cost: 20, hp: 3, atk: 2, spd: 2, range: 1, dmg: 'sharp', tag: 'Hal', added: true,
               text: 'Cheap, fast filler.' },
  farmer:    { name: 'Farmer', rarity: 'common', type: 'unit', cost: 70, hp: 7, atk: 4, spd: 1, range: 2, dmg: 'sharp', tag: 'Far', added: true,
               text: 'Its pitchfork reaches 2 tiles.' },
  bard:      { name: 'Bard', rarity: 'common', type: 'unit', cost: 40, hp: 6, atk: 0, spd: 1, range: 1, dmg: 'blunt', tag: 'Brd', added: true,
               text: 'Allies next to it get +1 attack.' },

  // ---------- Uncommon ----------
  bank_robbers: { name: 'Bank Robbers', rarity: 'uncommon', type: 'unit', cost: 500, hp: 20, atk: 8, spd: 1, range: 1, dmg: 'blunt', w: 1, h: 2, tag: 'Rob',
                  text: 'Gain 800 coins when played. Attacks once, hitting a 3×3 area, then splits into 2 Peasants.' },
  archer:       { name: 'Archer', rarity: 'uncommon', type: 'unit', cost: 200, hp: 7, atk: 5, spd: 1, range: 8, dmg: 'arrow', tag: 'Arc' },
  shield_bearer:{ name: 'Shield Bearer', rarity: 'uncommon', type: 'unit', cost: 100, hp: 10, atk: 5, spd: 1, range: 1, dmg: 'blunt', shield: true, tag: 'ShB' },
  quick_draw:   { name: 'Quick Draw', rarity: 'uncommon', type: 'planning', cost: 30, text: "Doesn't use an action, and can be played on your opponent's turn too. Draw 3 cards." },
  pillage:      { name: 'Pillage', rarity: 'uncommon', type: 'planning', cost: 0, text: 'Steal 100 coins from your opponent.' },
  hay_baler:    { name: 'Hay Baler', rarity: 'uncommon', type: 'unit', cost: 150, hp: 8, atk: 4, spd: 1, range: 4, dmg: 'above', tag: 'Hay', added: true,
                  text: 'Lobs hay bales over shields.' },
  healer:       { name: 'Healer', rarity: 'uncommon', type: 'unit', cost: 125, hp: 10, atk: 2, spd: 1, range: 1, dmg: 'blunt', tag: 'Hea', added: true,
                  text: 'At the start of your turn, heals the 2 most hurt allies within 3 tiles by 4.' },

  // ---------- Rare ----------
  knight:          { name: 'Knight', rarity: 'rare', type: 'unit', cost: 400, hp: 45, atk: 8, spd: 1, range: 1, dmg: 'blunt', shield: true, tag: 'Kni' },
  social_pressure: { name: 'Social Pressure', rarity: 'rare', type: 'planning', cost: 0,
                     text: 'Discard any number of cards. Your opponent discards that many, at random.' },
  arrow_volley:    { name: 'Arrow Volley', rarity: 'rare', type: 'battle', cost: 200, text: 'Deal 10 arrow damage to enemies in a 3×3 area.' },
  wheelbarrow:     { name: 'Wheelbarrow', rarity: 'rare', type: 'unit', cost: 225, hp: 22, atk: 9, spd: 3, range: 1, dmg: 'blunt', tag: 'Whl', added: true,
                     text: 'Charge: double damage after moving 3+ tiles in a straight line this turn.' },
  catapult:        { name: 'Catapult', rarity: 'rare', type: 'unit', cost: 350, hp: 15, atk: 10, spd: 0, range: 10, dmg: 'above', w: 1, h: 2, tag: 'Cat', added: true,
                     text: "Can't move. Fires every other turn." },

  // ---------- Epic ----------
  chicken_man:  { name: 'Chicken Man', rarity: 'epic', type: 'unit', cost: 500, hp: 5, atk: 0, spd: 1, range: 1, dmg: 'blunt', tag: 'CMn',
                  text: 'Spawns 1–2 Chickens at the start of your turn.' },
  snake_archer: { name: 'Snake Archer', rarity: 'epic', type: 'unit', cost: 325, hp: 5, atk: 4, spd: 1, range: 5, dmg: 'arrow', tag: 'SnA',
                  text: 'Spawns a Snake where it hits.' },
  fireball:     { name: 'Fireball', rarity: 'epic', type: 'battle', cost: 350,
                  text: '15 damage from above to enemies in a 3×3 area. Leaves fire there for 3 turns: 3 damage per turn.' },
  chicken_bomb: { name: 'Chicken Bomb', rarity: 'epic', type: 'battle', cost: 500,
                  text: '5 damage from above on a 3×3 area plus one tile out from each side. Up to 4 empty tiles hit become Chickens.' },
  harvester:    { name: 'Harvester', rarity: 'epic', type: 'unit', cost: 400, hp: 40, atk: 9, spd: 1.5, range: 1, dmg: 'sharp', tag: 'Hrv', added: true,
                  text: 'Spinning scythes: hits every enemy next to it at once.' },

  // ---------- Legendary (max 3 copies) ----------
  chicken_man_man:    { name: 'Chicken Man Man', rarity: 'legendary', type: 'unit', cost: 1100, hp: 100, atk: 0, spd: 1, range: 1, dmg: 'blunt', w: 2, h: 2, tag: 'CMM',
                        text: 'Summons 1 Chicken Man every other turn.' },
  ice_giant:          { name: 'Ice Giant', rarity: 'legendary', type: 'unit', cost: 1200, hp: 150, atk: 15, spd: 1, range: 1, dmg: 'above', w: 2, h: 3, tag: 'ICE',
                        text: 'Stomps a 2×2 area every turn.' },
  king_chicken:       { name: 'King Chicken', rarity: 'legendary', type: 'unit', cost: 500, hp: 20, atk: 12, spd: 3, range: 1, dmg: 'sharp', tag: 'KCh',
                        text: 'Brings 2 Chickens when placed. After each move, 3 random allied Chickens become Chicken Knights.' },
  chickenification:   { name: 'Chickenification', rarity: 'legendary', type: 'battle', cost: 700, text: 'During the battle, turn one enemy unit into a Chicken.' },
  pocket_chicken_man: { name: 'Pocket Chicken Man', rarity: 'legendary', type: 'planning', cost: 250,
                        text: 'A Chicken card goes into your hand at the start of each of your planning turns this round.' },
  super_peasant:      { name: 'Super Peasant', rarity: 'legendary', type: 'unit', cost: 750, hp: 5, atk: 3, spd: 1, range: 1, dmg: 'blunt', tag: 'Pea', added: true,
                        text: 'Looks like a Peasant. The first time it would die, it becomes Super Peasant: 60 HP, 20 attack, speed 4, flies and attacks from above.' },

  // ===================================================================
  // Set 2: The good, the bad, and the old (the owner's design, 2026-12-29).
  // Gaps the owner's list left were filled with defaults (see GONE_FOUL.md).
  // ===================================================================

  // ---------- Common ----------
  raptor:           { set: 'good_bad_old', name: 'Raptor', rarity: 'common', type: 'unit', cost: 125, hp: 6, atk: 5, spd: 3, range: 1, dmg: 'sharp', w: 2, h: 1, tag: 'Rap' },
  spear_thrower:    { set: 'good_bad_old', name: 'Spear Thrower', rarity: 'common', type: 'unit', cost: 150, hp: 3, atk: 10, spd: 1, range: 4, dmg: 'arrow', tag: 'Spr',
                      text: 'Throws spears up to 4 tiles.' },
  holy_light:       { set: 'good_bad_old', name: 'Holy Light', rarity: 'common', type: 'battle', cost: 100,
                      text: 'Heal every ally in a 3×3 area by 8.' },
  skeleton_warrior: { set: 'good_bad_old', name: 'Skeleton Warrior', rarity: 'common', type: 'unit', cost: 80, hp: 3, atk: 4, spd: 1, range: 1, dmg: 'sharp', shield: 10, tag: 'Skl',
                      text: 'Its 10-point shield can break.' },
  shadow_walker:    { set: 'good_bad_old', name: 'Shadow Walker', rarity: 'common', type: 'unit', cost: 175, hp: 3, atk: 5, spd: 1, range: 1, dmg: 'sharp', tag: 'Shd',
                      text: "When the battle starts, it teleports next to a random enemy and hits it for 7. Shields don't stop that hit." },

  // ---------- Uncommon ----------
  flag_bearer:      { set: 'good_bad_old', name: 'Flag Bearer', rarity: 'uncommon', type: 'unit', cost: 175, hp: 8, atk: 4, spd: 2, range: 1, dmg: 'blunt', tag: 'Flg',
                      text: 'Allies within 2 tiles get +1 attack and move 1 tile further.' },
  boxer:            { set: 'good_bad_old', name: 'Boxer', rarity: 'uncommon', type: 'unit', cost: 150, hp: 10, atk: 6, spd: 1, range: 1, dmg: 'blunt', tag: 'Box' },
  wall:             { set: 'good_bad_old', name: 'Wall', rarity: 'uncommon', type: 'planning', cost: 50, place: { w: 1, h: 3 },
                      text: 'Build a 1×3 wall anywhere between the two zones. Nothing can break it. It blocks walking, arrows and bullets, but not attacks from above or flying units.' },

  // ---------- Rare ----------
  head_count:       { set: 'good_bad_old', name: 'Head Count', rarity: 'rare', type: 'planning', cost: 0,
                      text: 'Gain 10 coins for every unit on the board.' },
  valkyrie:         { set: 'good_bad_old', name: 'Valkyrie', rarity: 'rare', type: 'unit', cost: 250, hp: 18, atk: 8, spd: 3, range: 1, dmg: 'sharp', fly: true, tag: 'Val',
                      text: 'Flies over units and walls.' },
  musketeer:        { set: 'good_bad_old', name: 'Musketeer', rarity: 'rare', type: 'unit', cost: 300, hp: 4, atk: 30, spd: 1, range: 8, dmg: 'bullet', tag: 'Msk',
                      text: 'Bullets go straight through shields. Fires every third turn.' },

  // ---------- Epic ----------
  time_dilation:    { set: 'good_bad_old', name: 'Time Dilation', rarity: 'epic', type: 'planning', cost: 100,
                      text: 'Your opponent throws away 2 random cards from their hand.' },
  hands_of_fate:    { set: 'good_bad_old', name: 'Hands of Fate', rarity: 'epic', type: 'battle', cost: 200, aim: false,
                      text: 'For the rest of the battle, all your units have a shield, even ones that appear later.' },
  cursed_sword:     { set: 'good_bad_old', name: 'Cursed Sword', rarity: 'epic', type: 'battle', cost: 100, aim: false,
                      text: 'For their next 3 turns, every enemy does half damage.' },

  // ---------- Legendary (max 3 copies) ----------
  dark_peasant:     { set: 'good_bad_old', name: 'Dark Peasant', rarity: 'legendary', type: 'unit', cost: 1500, hp: 15, atk: 10, spd: 1, range: 2, dmg: 'blunt', shield: true, tag: 'DkP',
                      text: 'Attacks from outside the 3×3 around it (arrows, bullets, battle cards, fire) do no damage to your units inside it, and Chicken Bombs make no Chickens there.' },
  chrono_mancer:    { set: 'good_bad_old', name: 'Chrono Mancer', rarity: 'legendary', type: 'unit', cost: 1750, hp: 8, atk: 11, spd: 2, range: 1, dmg: 'blunt', tag: 'Chr',
                      text: "A unit it hits can't move on its next turn." },
  void_monarch:     { set: 'good_bad_old', name: 'Void Monarch', rarity: 'legendary', type: 'unit', cost: 600, hp: 40, atk: 14, spd: 3, range: 1, dmg: 'sharp', fly: true, tag: 'Voi',
                      text: 'Teleports: it moves through units and walls.' },
  super_boxer:      { set: 'good_bad_old', name: 'Super Boxer', rarity: 'legendary', type: 'unit', cost: 450, hp: 35, atk: 12, spd: 2, range: 1, dmg: 'blunt', tag: 'SBx' },
  transmutation:    { set: 'good_bad_old', name: 'Transmutation', rarity: 'legendary', type: 'planning', cost: 500,
                      text: 'Turn every Peasant you have on the board into a random Rare-or-better unit.' },

  // ---------- Tokens (made by other cards, never in packs) ----------
  chicken:        { name: 'Chicken', rarity: 'token', type: 'unit', cost: 0, hp: 1, atk: 3, spd: 3, range: 1, dmg: 'sharp', tag: 'chk' },
  snake:          { name: 'Snake', rarity: 'token', type: 'unit', cost: 0, hp: 3, atk: 2, spd: 2, range: 1, dmg: 'sharp', tag: 'snk' },
  chicken_knight: { name: 'Chicken Knight', rarity: 'token', type: 'unit', cost: 0, hp: 10, atk: 5, spd: 2, range: 1, dmg: 'sharp', shield: true, tag: 'CKn' },
};

// The numbers inside each special ability, all in one table so they're easy
// to tune. rules.js reads them as CARDS[id].ability. When you change one,
// change the card's text too.
const ABILITY = {
  bank_robbers:    { gain: 800 },              // coins when played
  bank_heist:      { gain: 250 },               // coins
  pillage:         { steal: 100 },               // coins taken from the opponent
  harvest:         { draw: 2 },                  // cards drawn
  quick_draw:      { draw: 3 },
  chicken_man:     { min: 1, max: 2 },           // Chickens per turn
  chicken_man_man: { every: 2 },                 // summons a Chicken Man every 2nd turn
  healer:          { heal: 4, reach: 3, targets: 2 }, // HP healed, tiles away, allies healed
  bard:            { boost: 1 },                 // extra attack for allies next to it
  wheelbarrow:     { charge: 2 },                // damage multiplier after a charge
  king_chicken:    { knights: 3, chicks: 2 },    // Chickens knighted after each move, Chickens it brings
  snake_archer:    { snakes: 1 },                // Snakes per hit
  ice_giant:       { reload: 1 },                // attacks every turn
  catapult:        { reload: 2 },                // every 2nd turn
  super_peasant:   { hp: 60, atk: 20, spd: 4 },  // its powered-up form
  arrow_volley:    { dmg: 10 },
  fireball:        { dmg: 15, burn: 3, turns: 3 },
  chicken_bomb:    { dmg: 5, chickens: 4 },      // most Chickens it can make
  // Set 2
  shadow_walker:   { strike: 7 },                // damage of its surprise hit
  flag_bearer:     { atk: 1, spd: 1, reach: 2 }, // bonus for allies within `reach` tiles
  head_count:      { per: 10 },                  // coins per unit on the board
  musketeer:       { reload: 3 },                // fires every 3rd turn
  holy_light:      { heal: 8 },
  time_dilation:   { discard: 2 },               // cards the opponent loses from their hand
  cursed_sword:    { turns: 3 },                 // enemy turns at half damage
  dark_peasant:    { reach: 1 },                 // protects units within 1 tile (its 3×3)
  chrono_mancer:   { freeze: 1 },                // turns a hit unit can't move
};
for (const [id, a] of Object.entries(ABILITY)) CARDS[id].ability = a;
const ab = id => CARDS[id].ability || {};

// What special cards are good at, so the bot knows what counters what
// (bot.js). Stats already tell it some things on their own: "above"
// damage, shields, ranged (range 3+), fast (speed 2+) and hitters
// (attack 10+). Add a line here for any new card with a special job:
//   area     hits several enemies at once
//   swarm    fills the board with lots of small units
//   removal  gets rid of one big unit
//   support  helps allies instead of fighting
const TRAITS = {
  bank_robbers: ['area'], harvester: ['area'], ice_giant: ['area'],
  arrow_volley: ['area'], fireball: ['area', 'above'], chicken_bomb: ['area', 'above', 'swarm'],
  chicken_man: ['swarm'], chicken_man_man: ['swarm'], pocket_chicken_man: ['swarm'], king_chicken: ['swarm'],
  snake_archer: ['swarm'], chickenification: ['removal'], healer: ['support'], bard: ['support'],
  // Set 2. "pierce" = goes through shields (the bot treats it like "above").
  musketeer: ['pierce'], shadow_walker: ['pierce'], holy_light: ['support'], flag_bearer: ['support'],
  hands_of_fate: ['support'], cursed_sword: ['support'], dark_peasant: ['support'], transmutation: ['swarm'],
};

// The sets. Every card says which one it's from (Gone Foul if it doesn't say).
const SETS = {
  gone_foul: { name: 'Gone Foul', short: 'Gone Foul' },
  good_bad_old: { name: 'The good, the bad, and the old', short: 'Good, Bad & Old' },
};

// Fill in what every card has, so the rest of the code can rely on it.
for (const [id, c] of Object.entries(CARDS)) {
  c.id = id;
  c.w = c.w || 1;
  c.h = c.h || 1;
  c.set = c.set || 'gone_foul';
  if (c.type === 'unit' && c.range == null) c.range = 1;
}

// The order rarities are shown in, and their names on screen.
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'token'];
const RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', token: 'Token' };
const TYPE_NAME = { unit: 'Unit', planning: 'Planning action', battle: 'Battle action' };
const DMG_NAME = { blunt: 'blunt', sharp: 'sharp', arrow: 'arrow', above: 'from above', bullet: 'bullet' };

// Every card you can find in a pack (everything except tokens), in set order.
const SET_CARDS = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'token');
// The cards of one set, like cardsOfSet('gone_foul').
const cardsOfSet = set => SET_CARDS.filter(id => CARDS[id].set === set);

// The basic, no-frills deck everyone starts with: 20 commons.
const STARTER_DECK = [
  ...Array(5).fill('peasant'), ...Array(4).fill('squire'), ...Array(3).fill('protector'),
  ...Array(2).fill('poacher'), ...Array(3).fill('halfling'), 'farmer', ...Array(2).fill('harvest'),
];

// How many copies of a card a deck may hold.
const copyLimit = id => CARDS[id].rarity === 'legendary' ? LEGEND_MAX : COPY_MAX;
