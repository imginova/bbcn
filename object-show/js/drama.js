/* =====================================================================
   drama.js: everything that happens OFF SCREEN between challenges.

     randomEvents()      surprise happenings with real effects: injuries,
                         training, pranks, fights, secret meetings,
                         going viral, scandals, alliances falling apart...
     makeConfessionals() objects talking to the camera about what they
                         really think. They're always TRUE, so they're
                         hints about who's after you.
     makeEncounter()     someone comes up to YOU (a compliment, a threat,
                         a deal, a secret, an apology, a favor) and you
                         pick how to answer: replyEncounter(i).

   Everything here is called by beginEpisode in season.js, and what it
   returns is stored in S.cur and drawn by screens.js.
   ===================================================================== */

// A random object still in the game, maybe you (EVENT_ON_YOU of the time,
// when `canBeYou`), never anyone in `not`.
function someone(not = [], canBeYou = true) {
  const pool = alive().filter(c => !not.includes(c) && !c.isPlayer);
  if (canBeYou && me().alive && !not.includes(me()) && chance(EVENT_ON_YOU)) return me();
  return pool.length ? pick(pool) : null;
}
// Names in event lines: "YOU" when it's the player.
const who = c => c.isPlayer ? '<b class="hl">YOU</b>' : nm(c);
const statName = id => STATS.find(s => s.id === id).short;

// ---------------------------------------------------------------------
// Random events
// ---------------------------------------------------------------------
// Each has a weight (how often it's picked) and run(), which makes it
// happen and returns a line for the recap, or null if it can't happen now.

const EVENTS = [
  { weight: 3, run() { // an injury: one stat counts 2 lower this episode
    const c = someone(); if (!c) return null;
    const stat = pick(STATS).id;
    c.hurt = { stat, ep: S.ep };
    recordMoment(c, 'got hurt', 4, 0);
    return `${who(c)} ${pick(['tripped over a camera cable', 'got stuck in a vending machine', 'fell off the stage', 'got chipped by a slamming door', 'sprained something important'])}. <span class="down">${statName(stat)} -${HURT} this episode</span>`;
  } },
  { weight: 2, run() { // training: one stat goes up for good
    const c = someone(); if (!c) return null;
    const stat = pick(STATS.filter(s => c.stats[s.id] < STAT_MAX));
    if (!stat) return null;
    c.stats[stat.id]++;
    return `${who(c)} ${pick(['trained all night', 'found an old training video', 'did a hundred push-ups (somehow)', 'studied the rulebook'])}. <span class="up">${stat.short} +1</span>`;
  } },
  { weight: 3, run() { // a prank
    const a = someone([], false), b = a && someone([a]); if (!a || !b) return null;
    bump(b.id, a.id, -15);
    a.fans += 3;
    recordMoment(a, `pranked ${b.name}`, 2, 4);
    recordMoment(b, `got pranked by ${a.name}`, 4, 0);
    return `${nm(a)} ${pick(['put glue on', 'filled packing peanuts into', 'swapped the nameplate on', 'drew a mustache on'])} ${b.isPlayer ? 'YOUR stuff' : nm(b) + '\'s stuff'}. <span class="dim">(${b.isPlayer ? 'you' : esc(b.name)} won't forget that)</span>`;
  } },
  { weight: 2, run() { // a secret meeting (a hint that an alliance might be coming)
    const a = someone([], false), b = a && someone([a], false); if (!a || !b) return null;
    bump(a.id, b.id, 12); bump(b.id, a.id, 12);
    return `${nm(a)} and ${nm(b)} were seen sneaking off for a secret meeting. <span class="dim">What are they planning?</span>`;
  } },
  { weight: 2, run() { // a fight
    const a = someone([], false), b = a && someone([a]); if (!a || !b) return null;
    bump(a.id, b.id, -15); bump(b.id, a.id, -15);
    a.haters += 3; b.haters += 3;
    recordMoment(a, `fought with ${b.name}`, 1, 4);
    recordMoment(b, `fought with ${a.name}`, 1, 4);
    return `${nm(a)} and ${who(b)} got into a shouting match about ${pick(TALK_TOPICS)}.`;
  } },
  { weight: 2, run() { // going viral
    const c = someone(); if (!c) return null;
    c.fans += 10;
    recordMoment(c, 'went viral', 8, 0);
    return `${who(c)} went viral after ${pick(['a clip of a perfect dance move', 'saving a cat from a tree', 'a hilarious faceplant', 'singing in the hallway'])}. <span class="up">+10 fans</span>`;
  } },
  { weight: 2, run() { // a scandal
    const c = someone(); if (!c) return null;
    c.haters += 8;
    recordMoment(c, 'got caught in a scandal', 0, 8);
    return `${who(c)} got caught ${pick(['eating the host\'s lunch', 'reading someone else\'s diary', 'cheating at cards', 'being rude to a fan'])}. <span class="down">+8 haters</span>`;
  } },
  { weight: 1, run() { // fan mail
    const c = someone(); if (!c) return null;
    c.fans += 5;
    recordMoment(c, 'got a pile of fan mail', 4, 0);
    return `${who(c)} got a whole sack of fan mail. <span class="up">+5 fans</span>`;
  } },
  { weight: 2, run() { // a rumor nobody can trace
    const b = someone(); if (!b) return null;
    alive().filter(o => o !== b && !o.isPlayer && chance(0.4)).forEach(o => bump(o.id, b.id, -5));
    recordMoment(b, 'was the subject of a rumor', 2, 2);
    return `A rumor is going around that ${who(b)} ${pick(['wants everyone gone', 'is secretly the host\'s favorite', 'cheated in the last challenge', 'talks in their sleep about winning'])}. Nobody knows who started it.`;
  } },
  { weight: 2, run() { // an alliance falls apart
    const al = pick(S.alliances.filter(a => a.members.some(m => m !== PLAYER)));
    if (!al) return null;
    // Whoever likes the others least walks out (never you: you choose for yourself).
    const avg = m => al.members.filter(o => o !== m).reduce((sum, o) => sum + S.rel[m][o], 0) / Math.max(1, al.members.length - 1);
    const leaver = byId(al.members.filter(m => m !== PLAYER).sort((a, b) => avg(a) - avg(b))[0]);
    al.members = al.members.filter(m => m !== leaver.id);
    al.members.forEach(m => bump(m, leaver.id, -10));
    if (al.members.length < 2) S.alliances = S.alliances.filter(a => a !== al);
    recordMoment(leaver, `walked out on ${al.name}`, 1, 3);
    return `<i>${esc(al.name)}</i> is falling apart: ${nm(leaver)} quit after an argument.${al.members.includes(PLAYER) ? ' <span class="bad">That was YOUR alliance.</span>' : ''}`;
  } },
  { weight: 1, run() { // the host's favorite
    const c = someone(); if (!c) return null;
    c.fans += 6;
    recordMoment(c, 'got a shout-out from the host', 4, 1);
    return `${HOST.name} called ${who(c)} "the one to watch" on the show's channel. <span class="up">+6 fans</span>`;
  } },
];

function randomEvents() {
  let count = EVENTS_MIN + (chance(EVENTS_EXTRA) ? 1 : 0) + (alive().length >= EVENTS_BIG_CAST ? 1 : 0);
  const lines = [];
  for (let tries = 0; lines.length < count && tries < count * 4; tries++) {
    const ev = weightedPick(EVENTS);
    const line = ev.run();
    if (line) lines.push(line);
  }
  return lines;
}

// Picks one item from a list whose items each have a `weight`.
function weightedPick(list) {
  let r = Math.random() * list.reduce((sum, x) => sum + x.weight, 0);
  for (const x of list) { r -= x.weight; if (r <= 0) return x; }
  return list[0];
}

// ---------------------------------------------------------------------
// Confessionals
// ---------------------------------------------------------------------
// Each confessional is one object talking to the camera. The lines are
// built from what that object REALLY thinks right now, so they're clues.

function confessionalFor(c) {
  const p = me(), others = alive().filter(o => o !== c);
  if (!others.length) return null;
  const byLike = others.slice().sort((a, b) => S.rel[c.id][b.id] - S.rel[c.id][a.id]);
  const options = [];
  if (p.alive && p !== c) {
    const r = S.rel[c.id][PLAYER];
    if (r >= 30) options.push(pick([`Honestly? ${nm(p)} is my favorite person here.`, `I'd never vote for ${nm(p)}. Never.`, `${nm(p)} gets me. That's rare.`]));
    if (r <= -30) options.push(pick([`${nm(p)} needs to go. Soon.`, `Everyone thinks ${nm(p)} is so nice. I don't buy it.`, `If ${nm(p)} is up, they're getting my vote.`]));
  }
  const worst = byLike[byLike.length - 1];
  if (S.rel[c.id][worst.id] < 0 && !worst.isPlayer) options.push(`If I had to vote someone out right now? ${nm(worst)}. Easy.`);
  const best = byLike[0];
  if (S.rel[c.id][best.id] >= 30 && !best.isPlayer) options.push(`${nm(best)} is my rock in this game.`);
  const al = allianceOf(c.id);
  if (al) {
    const target = allianceTarget(al, alive().map(o => o.id));
    if (target !== null && target !== undefined) options.push(`<i>${esc(al.name)}</i> is running this game. ${byId(target).isPlayer ? `<b class="bad">${esc(byId(target).name)}</b>` : nm(byId(target))} won't see it coming.`);
  }
  const star = others.slice().sort((a, b) => b.wins - a.wins)[0];
  if (star.wins >= 2) options.push(`${nm(star)} has won ${star.wins} challenges. Somebody has to stop them.`);
  if (c.good.length) options.push(`${KINDS[c.good[0]].name}? That's my thing. Bring it on.`);
  if (c.hurt && c.hurt.ep === S.ep) options.push('I\'m hurt, but I am NOT going home like this.');
  options.push(`${esc(c.catch)} That's all I'm saying.`);
  // Lines about the player are the most useful, so they come up more often.
  const aboutYou = options.filter(o => o.includes('is-me'));
  return aboutYou.length && chance(0.5) ? pick(aboutYou) : pick(options);
}

function makeConfessionals() {
  const speakers = shuffle(alive().filter(c => !c.isPlayer)).slice(0, CONFESSIONALS);
  return speakers.map(c => ({ id: c.id, text: confessionalFor(c) })).filter(x => x.text);
}

// ---------------------------------------------------------------------
// Encounters: someone comes up to you
// ---------------------------------------------------------------------
// Each kind says when it can happen (`can`), what they say (`say`) and the
// answers you can give (`answers`, each with its effect). Answering is free.

const ENCOUNTERS = {
  compliment: {
    can: c => S.rel[c.id][PLAYER] >= 25,
    say: () => pick(['I just wanted to say... you\'re doing really great out there.', 'You\'re my favorite contestant. Don\'t tell anyone.', 'Hey, nice work last episode!']),
    answers: [
      { text: 'Thanks, you\'re great too!', run: e => { bump(e.from, PLAYER, 8); return [`${nm(byId(e.from))} beams.`, 8]; } },
      { text: 'Uh... okay.', run: () => ['An awkward silence.', 0] },
      { text: 'Flattery won\'t work on me.', run: e => { bump(e.from, PLAYER, -8); me().fans += 1; return [`${nm(byId(e.from))} walks off, hurt.`, -8]; } },
    ],
  },
  threat: {
    can: c => S.rel[c.id][PLAYER] <= -25,
    say: () => pick(['Watch your back. I mean it.', 'You won\'t last another episode.', 'Enjoy it while it lasts. You\'re next.']),
    answers: [
      { text: 'Bring it on!', run: e => { bump(e.from, PLAYER, -8); me().fans += 5; me().haters += 3; recordMoment(me(), `stood up to ${byId(e.from).name}`, 4, 2); return ['The cameras caught the whole thing. +5 fans, +3 haters', -8]; } },
      { text: 'Can\'t we just get along?', run: e => {
        if (chance(0.4 + me().stats.cha * 0.05)) { bump(e.from, PLAYER, 15); return [`${nm(byId(e.from))} thinks about it. "...Maybe."`, 15]; }
        bump(e.from, PLAYER, -3); return [`${nm(byId(e.from))} laughs at you.`, -3];
      } },
      { text: 'Tell the host', run: e => { const f = byId(e.from); bump(e.from, PLAYER, -15); f.haters += 6; recordMoment(f, 'threatened another contestant', 0, 5); return [`${HOST.name} calls ${nm(f)} out on camera. +6 haters for them`, -15]; } },
    ],
  },
  deal: {
    can: c => S.rel[c.id][PLAYER] >= -5 && ['sneaky', 'leader', 'knowall', 'chaotic'].includes(c.pers),
    about: c => { const opts = alive().filter(o => o !== c && !o.isPlayer).sort((a, b) => S.rel[c.id][a.id] - S.rel[c.id][b.id]); return opts[0] || null; },
    say: e => `Let's make a deal. If you vote out ${esc(byId(e.about).name)} with me, I won't vote for you.`,
    answers: [
      { text: 'Deal.', run: e => { S.pact = { from: e.from, target: e.about, ep: S.ep }; bump(e.from, PLAYER, 5); return [`You shake on it. <span class="dim">(It only matters in a contestant vote this episode.)</span>`, 5]; } },
      { text: 'No thanks.', run: e => { bump(e.from, PLAYER, -4); return ['"Your loss."', -4]; } },
      { text: 'Tell them about the deal', run: e => { const t = byId(e.about); bump(e.about, PLAYER, 12); bump(e.about, e.from, -20); bump(e.from, PLAYER, -15); return [`${nm(t)} is grateful you warned them, and furious at ${nm(byId(e.from))}.`, -15]; } },
    ],
  },
  secret: {
    can: c => S.rel[c.id][PLAYER] >= 30,
    about: c => { const opts = alive().filter(o => o !== c && !o.isPlayer).sort((a, b) => S.rel[a.id][PLAYER] - S.rel[b.id][PLAYER]); return opts[0] || null; },
    say: e => `Psst. ${esc(byId(e.about).name)} doesn't like you. Like, at all. Be careful.`,
    answers: [
      { text: 'Thanks for the heads up.', run: e => { bump(e.from, PLAYER, 6); return ['"That\'s what friends are for."', 6]; } },
      { text: 'Go confront them', run: e => { const t = byId(e.about); bump(e.about, PLAYER, -10); me().fans += 4; recordMoment(me(), `confronted ${t.name}`, 3, 2); return [`You march up to ${nm(t)}. It gets loud. +4 fans`, 0]; } },
      { text: 'Try to make peace with them', run: e => {
        const t = byId(e.about);
        if (chance(0.35 + me().stats.cha * 0.05)) { bump(e.about, PLAYER, 14); return [`You and ${nm(t)} clear the air. They like you more (+14).`, 0]; }
        bump(e.about, PLAYER, -4); return [`${nm(t)} isn't interested (-4).`, 0];
      } },
    ],
  },
  apology: {
    can: c => S.rel[c.id][PLAYER] <= -15 && ['friendly', 'loyal', 'shy', 'goofy'].includes(c.pers),
    say: () => pick(['Sorry about before. Friends?', 'I was a jerk. I\'m sorry.', 'Can we start over?']),
    answers: [
      { text: 'Friends.', run: e => { bump(e.from, PLAYER, 20); recordMoment(byId(e.from), `made up with ${me().name}`, 3, 0); return ['A hug! The viewers say "aww".', 20]; } },
      { text: 'Not yet.', run: e => { bump(e.from, PLAYER, 3); return ['"Okay. I get it."', 3]; } },
      { text: 'Never.', run: e => { bump(e.from, PLAYER, -10); me().fans += 3; me().haters += 2; recordMoment(me(), `refused ${byId(e.from).name}'s apology`, 2, 3); return ['Cold. The viewers gasp. +3 fans, +2 haters', -10]; } },
    ],
  },
  practice: {
    can: () => true,
    say: () => `Can you help me practice for ${KINDS[S.cur.kind].name}?`,
    answers: [
      { text: 'Sure!', run: e => {
        // Practicing together helps you both a little in this episode's challenge.
        const stat = KINDS[S.cur.kind].stat;
        byId(e.from).boost = { stat, ep: S.ep };
        me().boost = { stat, ep: S.ep };
        bump(e.from, PLAYER, 12);
        return [`You practice together. You both get ${statName(stat)} +${PRACTICE} for this challenge.`, 12];
      } },
      { text: 'Sorry, I\'m busy.', run: e => { bump(e.from, PLAYER, -4); return ['"Oh. Okay."', -4]; } },
    ],
  },
};

// Maybe someone comes up to you this episode. Returns
// { kind, from, about, text, answers: [texts], result } or null.
function makeEncounter() {
  if (!chance(ENCOUNTER_CHANCE)) return null;
  const people = shuffle(alive().filter(c => !c.isPlayer));
  for (const kind of shuffle(Object.keys(ENCOUNTERS))) {
    const E = ENCOUNTERS[kind];
    const from = people.find(c => E.can(c));
    if (!from) continue;
    const about = E.about ? E.about(from) : null;
    if (E.about && !about) continue;
    const e = { kind, from: from.id, about: about ? about.id : null, result: null };
    e.text = E.say(e);
    e.answers = E.answers.map(a => a.text.replace('them', about ? about.name : 'them'));
    return e;
  }
  return null;
}

// You picked answer `i`.
function replyEncounter(i) {
  const e = S.cur.encounter;
  if (!e || e.result) return;
  const [line, change] = ENCOUNTERS[e.kind].answers[i].run(e);
  const pts = change > 0 ? ` <span class="up">+${change}</span>` : change < 0 ? ` <span class="down">${change}</span>` : '';
  e.result = `You: "${esc(e.answers[i])}" ${line}${pts}`;
  save();
}

// After the vote: did you keep a deal you made this episode? (Called by
// votes.js with who you voted for, only in a contestant vote.)
function checkPact(votedFor) {
  const pact = S.pact;
  if (!pact || pact.ep !== S.ep) return;
  S.pact = null;
  const from = byId(pact.from);
  if (votedFor === pact.target) {
    bump(pact.from, PLAYER, 15);
    S.carry = (S.carry || []).concat(`You kept your deal with ${nm(from)}. They trust you now.`);
  } else {
    bump(pact.from, PLAYER, -20);
    recordMoment(me(), `broke a deal with ${from.name}`, 1, 6);
    S.carry = (S.carry || []).concat(`You broke your deal with ${nm(from)}. <span class="bad">They won't forget it.</span>`);
  }
}
