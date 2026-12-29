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
  farmer:    { name: 'Farmer', rarity: 'common', type: 'unit', cost: 60, hp: 7, atk: 4, spd: 1, range: 2, dmg: 'sharp', tag: 'Far', added: true,
               text: 'Its pitchfork reaches 2 tiles.' },
  bard:      { name: 'Bard', rarity: 'common', type: 'unit', cost: 40, hp: 6, atk: 0, spd: 1, range: 1, dmg: 'blunt', tag: 'Brd', added: true,
               text: 'Allies next to it get +1 attack.' },

  // ---------- Uncommon ----------
  bank_robbers: { name: 'Bank Robbers', rarity: 'uncommon', type: 'unit', cost: 500, hp: 20, atk: 8, spd: 1, range: 1, dmg: 'blunt', w: 1, h: 2, tag: 'Rob',
                  text: 'Gain 1000 coins when played. Attacks once, hitting a 3×3 area, then splits into 2 Peasants.' },
  archer:       { name: 'Archer', rarity: 'uncommon', type: 'unit', cost: 175, hp: 7, atk: 5, spd: 1, range: 8, dmg: 'arrow', tag: 'Arc' },
  shield_bearer:{ name: 'Shield Bearer', rarity: 'uncommon', type: 'unit', cost: 100, hp: 10, atk: 5, spd: 1, range: 1, dmg: 'blunt', shield: true, tag: 'ShB' },
  quick_draw:   { name: 'Quick Draw', rarity: 'uncommon', type: 'planning', cost: 60, text: "Doesn't use an action, and can be played on your opponent's turn too. Draw 3 cards." },
  pillage:      { name: 'Pillage', rarity: 'uncommon', type: 'planning', cost: 0, text: 'Steal 100 coins from your opponent.' },
  hay_baler:    { name: 'Hay Baler', rarity: 'uncommon', type: 'unit', cost: 150, hp: 8, atk: 4, spd: 1, range: 4, dmg: 'above', tag: 'Hay', added: true,
                  text: 'Lobs hay bales over shields.' },
  healer:       { name: 'Healer', rarity: 'uncommon', type: 'unit', cost: 200, hp: 6, atk: 0, spd: 1, range: 1, dmg: 'blunt', tag: 'Hea', added: true,
                  text: 'At the start of your turn, heals the most hurt ally within 3 tiles by 3.' },

  // ---------- Rare ----------
  knight:          { name: 'Knight', rarity: 'rare', type: 'unit', cost: 500, hp: 40, atk: 7, spd: 1, range: 1, dmg: 'blunt', shield: true, tag: 'Kni' },
  social_pressure: { name: 'Social Pressure', rarity: 'rare', type: 'planning', cost: 150,
                     text: 'Discard any number of cards. Your opponent discards that many, at random.' },
  arrow_volley:    { name: 'Arrow Volley', rarity: 'rare', type: 'battle', cost: 200, text: 'Deal 10 arrow damage to enemies in a 3×3 area.' },
  wheelbarrow:     { name: 'Wheelbarrow', rarity: 'rare', type: 'unit', cost: 350, hp: 15, atk: 8, spd: 3, range: 1, dmg: 'blunt', tag: 'Whl', added: true,
                     text: 'Charge: double damage after moving 3+ tiles in a straight line this turn.' },
  catapult:        { name: 'Catapult', rarity: 'rare', type: 'unit', cost: 600, hp: 12, atk: 10, spd: 0, range: 10, dmg: 'above', w: 1, h: 2, tag: 'Cat', added: true,
                     text: "Can't move. Fires every other turn." },

  // ---------- Epic ----------
  chicken_man:  { name: 'Chicken Man', rarity: 'epic', type: 'unit', cost: 350, hp: 5, atk: 0, spd: 1, range: 1, dmg: 'blunt', tag: 'CMn',
                  text: 'Spawns 1–3 Chickens at the start of your turn.' },
  snake_archer: { name: 'Snake Archer', rarity: 'epic', type: 'unit', cost: 325, hp: 5, atk: 4, spd: 1, range: 5, dmg: 'arrow', tag: 'SnA',
                  text: 'Spawns a Snake where it hits.' },
  fireball:     { name: 'Fireball', rarity: 'epic', type: 'battle', cost: 300,
                  text: '15 damage from above to enemies in a 3×3 area. Leaves fire there for 3 turns: 3 damage per turn.' },
  chicken_bomb: { name: 'Chicken Bomb', rarity: 'epic', type: 'battle', cost: 400,
                  text: '5 damage from above on a 3×3 area plus one tile out from each side. Each empty tile hit makes a Chicken.' },
  harvester:    { name: 'Harvester', rarity: 'epic', type: 'unit', cost: 700, hp: 30, atk: 6, spd: 1, range: 1, dmg: 'sharp', tag: 'Hrv', added: true,
                  text: 'Spinning scythes: hits every enemy next to it at once.' },

  // ---------- Legendary (max 3 copies) ----------
  chicken_man_man:    { name: 'Chicken Man Man', rarity: 'legendary', type: 'unit', cost: 3000, hp: 100, atk: 0, spd: 1, range: 1, dmg: 'blunt', w: 2, h: 2, tag: 'CMM',
                        text: 'Summons 1 Chicken Man every other turn.' },
  ice_giant:          { name: 'Ice Giant', rarity: 'legendary', type: 'unit', cost: 4000, hp: 150, atk: 15, spd: 1, range: 1, dmg: 'above', w: 2, h: 3, tag: 'ICE',
                        text: 'Stomps a 2×2 area, every other turn.' },
  king_chicken:       { name: 'King Chicken', rarity: 'legendary', type: 'unit', cost: 500, hp: 20, atk: 12, spd: 3, range: 1, dmg: 'sharp', tag: 'KCh',
                        text: 'After each move, 3 random allied Chickens become Chicken Knights.' },
  chickenification:   { name: 'Chickenification', rarity: 'legendary', type: 'planning', cost: 1000, text: 'Turn one enemy unit into a Chicken.' },
  pocket_chicken_man: { name: 'Pocket Chicken Man', rarity: 'legendary', type: 'planning', cost: 300,
                        text: 'A Chicken card goes into your hand at the start of each of your planning turns this round.' },
  super_peasant:      { name: 'Super Peasant', rarity: 'legendary', type: 'unit', cost: 2500, hp: 5, atk: 3, spd: 1, range: 1, dmg: 'blunt', tag: 'Pea', added: true,
                        text: 'Looks like a Peasant. The first time it would die, it becomes Super Peasant: 60 HP, 20 attack, speed 4, flies and attacks from above.' },

  // ---------- Tokens (made by other cards, never in packs) ----------
  chicken:        { name: 'Chicken', rarity: 'token', type: 'unit', cost: 0, hp: 1, atk: 3, spd: 3, range: 1, dmg: 'sharp', tag: 'chk' },
  snake:          { name: 'Snake', rarity: 'token', type: 'unit', cost: 0, hp: 3, atk: 2, spd: 2, range: 1, dmg: 'sharp', tag: 'snk' },
  chicken_knight: { name: 'Chicken Knight', rarity: 'token', type: 'unit', cost: 0, hp: 10, atk: 5, spd: 2, range: 1, dmg: 'sharp', shield: true, tag: 'CKn' },
};

// Fill in what every card has, so the rest of the code can rely on it.
for (const [id, c] of Object.entries(CARDS)) {
  c.id = id;
  c.w = c.w || 1;
  c.h = c.h || 1;
  if (c.type === 'unit' && c.range == null) c.range = 1;
}

// The order rarities are shown in, and their names on screen.
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'token'];
const RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', token: 'Token' };
const TYPE_NAME = { unit: 'Unit', planning: 'Planning action', battle: 'Battle action' };
const DMG_NAME = { blunt: 'blunt', sharp: 'sharp', arrow: 'arrow', above: 'from above' };

// Every card you can find in a pack (everything except tokens), in set order.
const SET_CARDS = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'token');

// The basic, no-frills deck everyone starts with: 20 commons.
const STARTER_DECK = [
  ...Array(5).fill('peasant'), ...Array(4).fill('squire'), ...Array(3).fill('protector'),
  ...Array(2).fill('poacher'), ...Array(3).fill('halfling'), 'farmer', ...Array(2).fill('harvest'),
];

// How many copies of a card a deck may hold.
const copyLimit = id => CARDS[id].rarity === 'legendary' ? LEGEND_MAX : COPY_MAX;
