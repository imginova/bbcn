/* =====================================================================
   screens.js: switching screens, and the flow of a match.

   Screens: title, decks, deck builder, packs, achievements, match. Only one is shown
   at a time (the others have the `hidden` attribute). The match flow
   lives here too: after every move, `afterMove()` decides what happens
   next (the bot's turn, the end of a round...).
   ===================================================================== */

let currentScreen = 'title';

function show(name) {
  currentScreen = name;
  for (const s of ['title', 'deck', 'coll', 'build', 'packs', 'ach', 'match']) $('scr-' + s).hidden = s !== name;
  $('btnMenu').hidden = name === 'title';
  $('crownsTop').textContent = save.crowns;
  deckDelArm = null;
  if (name === 'title') renderTitle();
  if (name === 'deck') renderDecks();
  if (name === 'coll') renderCollection();
  if (name === 'build') renderBuilder();
  if (name === 'packs') renderPacks();
  if (name === 'ach') renderAchievements();
  window.scrollTo(0, 0);
}

function renderTitle() {
  const { wins, losses } = save.stats;
  const problem = deckProblem();
  const name = activeDeck().name;
  $('titleNote').textContent = problem
    ? `Your active deck, "${name}": ${problem} Fix it in Decks.`
    : `Battling with "${name}". Record: ${wins} win${wins === 1 ? '' : 's'}, ${losses} loss${losses === 1 ? '' : 'es'}. You have ${save.crowns} crowns.`;
  $('btnPlay').disabled = !!problem;
}

// ---------- decks (the list of your saved decks) ----------

let deckDelArm = null;   // the deck whose Delete was clicked once (a second click deletes it)

// Cards sorted the way deck builders show them: cheapest first, then by name.
const byCost = (a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name);
// Common first up to Legendary, then Gone Foul before the second set, then cost.
const setOrder = id => Object.keys(SETS).indexOf(CARDS[id].set);
const byRarity = (a, b) => RARITIES.indexOf(CARDS[a].rarity) - RARITIES.indexOf(CARDS[b].rarity) || setOrder(a) - setOrder(b) || byCost(a, b);

function renderDecks() {
  $('deckCount').textContent = `${save.decks.length}/${DECK_SLOTS} decks`;
  let html = '';
  for (const d of save.decks) {
    const cards = playableCards(d.cards), problem = deckProblemFor(d.cards);
    const active = d.id === save.activeDeck;
    // The deck's picture is its most expensive unit, like a hero on a deck box.
    const cover = cards.filter(id => CARDS[id].type === 'unit').sort(byCost).pop();
    const c = cover && CARDS[cover];
    html += `<div class="deck-tile${active ? ' active' : ''}">
      <div class="dt-cover ${c ? 'r-' + c.rarity : ''}">${c ? `<span class="dt-tag">${esc(c.tag)}</span><span>${esc(c.name)}</span>` : '<span>Empty</span>'}</div>
      <div class="dt-name">${esc(d.name)}</div>
      <div class="dt-meta">${cards.length}/${DECK_MAX} cards${active ? ' · <b>Active</b>' : ''}</div>
      ${problem ? `<p class="warn dt-warn">${esc(problem)}</p>` : ''}
      <div class="dt-btns">
        <button data-edit="${d.id}">Edit</button>
        ${active ? '' : `<button data-use="${d.id}" ${problem ? 'disabled title="Finish the deck first"' : ''}>Make active</button>`}
        <button data-copy="${d.id}" ${save.decks.length >= DECK_SLOTS ? 'disabled' : ''}>Copy</button>
        ${save.decks.length > 1 ? `<button data-del="${d.id}" class="${deckDelArm === d.id ? 'danger' : ''}">${deckDelArm === d.id ? 'Sure? Delete' : 'Delete'}</button>` : ''}
      </div>
    </div>`;
  }
  if (save.decks.length < DECK_SLOTS) html += '<button class="deck-tile new" data-new>+ New deck</button>';
  $('deckTiles').innerHTML = html;
}

// ---------- collection (every card, found or not) ----------

const collView = { set: 'all', show: 'all', q: '' };   // the filters

function renderCollection() {
  const found = ids => ids.filter(id => owned(id) > 0).length;
  $('collCount').textContent = `${found(SET_CARDS)}/${SET_CARDS.length} found`;
  $('collSets').textContent = Object.entries(SETS).map(([set, s]) => `${s.name}: ${found(cardsOfSet(set))}/${cardsOfSet(set).length}`).join(' · ');

  const chip = (attr, value, label, now) => `<button data-${attr}="${value}" aria-pressed="${now === value}">${label}</button>`;
  $('collSet').innerHTML = chip('set', 'all', 'Both sets', collView.set) +
    Object.entries(SETS).map(([set, s]) => chip('set', set, esc(s.short), collView.set)).join('');
  $('collShow').innerHTML = chip('show', 'all', 'All cards', collView.show) + chip('show', 'owned', 'Found', collView.show) + chip('show', 'missing', 'Not found yet', collView.show);

  // Every card that passes the filters, by rarity, then set, then cost.
  const q = collView.q.trim().toLowerCase();
  const shown = SET_CARDS.filter(id => {
    const c = CARDS[id], have = owned(id) > 0;
    return (collView.set === 'all' || c.set === collView.set) &&
      (collView.show === 'all' || (collView.show === 'owned') === have) &&
      (!q || (c.name + ' ' + (c.text || '')).toLowerCase().includes(q));
  }).sort(byRarity);

  let html = '';
  for (const r of RARITIES.filter(r => r !== 'token')) {
    const ids = shown.filter(id => CARDS[id].rarity === r);
    if (!ids.length) continue;
    html += `<h3 class="coll-head r-${r}">${RARITY_NAME[r]} <small>${found(ids)}/${ids.length}${r === 'legendary' ? ` · max ${LEGEND_MAX} per deck` : ''}</small></h3><div class="b-grid">`;
    for (const id of ids) {
      const have = owned(id);
      html += `<div class="b-card">${cardHtml(id, have ? '' : 'off')}<span class="b-have">${have ? `Own ×${have}` : 'Not found yet'}</span></div>`;
    }
    html += '</div>';
  }
  $('collList').innerHTML = html || '<p class="note">No cards match.</p>';
}

// ---------- the deck builder ----------
// It edits a copy of the deck ("builder"), so Cancel can throw the changes away.

let builder = null;

function openBuilder(id) {
  const d = deckById(id);
  builder = {
    id: d ? d.id : null, cards: d ? d.cards.slice() : [], dirty: false,
    set: 'all', rarity: 'all', type: 'all', q: '', missing: false, clearArm: false, cancelArm: false,
  };
  $('bName').value = d ? d.name : `New deck ${save.decks.length + 1}`;
  $('bSearch').value = '';
  $('bMissing').checked = false;
  show('build');
}

function renderBuilder() {
  const b = builder;
  const cards = playableCards(b.cards);
  $('bCount').textContent = `${cards.length}/${DECK_MAX}`;

  // Filter chips: rarity and card type.
  const chip = (attr, value, label, now) => `<button data-${attr}="${value}" aria-pressed="${now === value}">${label}</button>`;
  $('bSet').innerHTML = chip('set', 'all', 'Both sets', b.set) +
    Object.entries(SETS).map(([set, s]) => chip('set', set, esc(s.short), b.set)).join('');
  $('bRarity').innerHTML = chip('rar', 'all', 'All', b.rarity) +
    RARITIES.filter(r => r !== 'token').map(r => chip('rar', r, RARITY_NAME[r], b.rarity)).join('');
  $('bType').innerHTML = chip('type', 'all', 'All', b.type) +
    ['unit', 'battle', 'planning'].map(t => chip('type', t, TYPE_NAME[t], b.type)).join('');

  // Your cards, cheapest first. Click one to add a copy.
  const q = b.q.trim().toLowerCase();
  const shown = SET_CARDS.filter(id => {
    const c = CARDS[id];
    return (b.missing || owned(id) > 0) && (b.rarity === 'all' || c.rarity === b.rarity) &&
      (b.type === 'all' || c.type === b.type) && (b.set === 'all' || c.set === b.set) && (!q || (c.name + ' ' + (c.text || '')).toLowerCase().includes(q));
  }).sort(byRarity);   // owner's choice: by rarity, then set
  $('bGrid').innerHTML = shown.length ? shown.map(id => {
    const have = owned(id), used = b.cards.filter(d => d === id).length, max = Math.min(have, copyLimit(id));
    const can = canAddCard(b.cards, id);
    return `<button class="b-card" data-add="${id}" ${can ? '' : 'aria-disabled="true"'} aria-label="Add ${esc(CARDS[id].name)}">
      ${cardHtml(id, have ? (can ? '' : 'full') : 'off')}
      <span class="b-have">${have ? `${used}/${max} in deck` : 'Not found yet'}</span>
    </button>`;
  }).join('') : '<p class="note">No cards match.</p>';

  // The deck list: one row per card, with how many copies.
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] || 0) + 1;
  $('bList').innerHTML = Object.keys(counts).sort(byCost).map(id => {
    const c = CARDS[id];
    return `<li><button class="b-row r-${c.rarity}" data-remove="${id}" aria-label="Take out one ${esc(c.name)}">
      <span class="b-cost">${c.cost === 0 ? 'Free' : c.cost}</span><span class="b-nm">${esc(c.name)}</span><span class="b-x">×${counts[id]}</span>
    </button></li>`;
  }).join('') || '<li class="note">Empty. Click a card to add it.</li>';

  // Totals by type, and anything stopping it from battling.
  const n = t => cards.filter(id => CARDS[id].type === t).length;
  const avg = cards.length ? Math.round(cards.reduce((s, id) => s + CARDS[id].cost, 0) / cards.length) : 0;
  const unknown = b.cards.length - cards.length;
  $('bInfo').textContent = `Units ${n('unit')} · Battle ${n('battle')} · Planning ${n('planning')} · Average cost ${avg}` +
    (unknown ? ` · ${unknown} card${unknown === 1 ? '' : 's'} this version can't use (kept)` : '');
  const problem = deckProblemFor(b.cards);
  $('bWarn').textContent = problem ? `Not ready to battle yet: ${problem} You can still save it.` : '';
  $('bSave').disabled = !b.id && save.decks.length >= DECK_SLOTS;
  $('bClear').textContent = b.clearArm ? 'Sure? Clear all' : 'Clear';
  $('bClear').classList.toggle('danger', b.clearArm);
  $('bCancel').textContent = b.cancelArm ? 'Discard changes?' : 'Cancel';
  $('bCancel').classList.toggle('danger', b.cancelArm);
}

// Every change in the builder goes through here, so the "are you sure"
// buttons go back to normal and the screen redraws.
function builderChanged(dirty) {
  if (dirty) builder.dirty = true;
  builder.clearArm = builder.cancelArm = false;
  renderBuilder();
}

function builderAdd(id) {
  if (!canAddCard(builder.cards, id)) return;
  builder.cards.push(id);
  builderChanged(true);
}

function builderRemove(id) {
  const i = builder.cards.lastIndexOf(id);
  if (i < 0) return;
  builder.cards.splice(i, 1);
  builderChanged(true);
}

// Fill in the starter deck's cards, as far as you own them and there's room.
function builderStarter() {
  const want = {};
  for (const id of STARTER_DECK) want[id] = (want[id] || 0) + 1;
  for (const [id, n] of Object.entries(want)) {
    while (builder.cards.filter(d => d === id).length < n && canAddCard(builder.cards, id)) builder.cards.push(id);
  }
  builderChanged(true);
}

function builderSave() {
  const name = $('bName').value.trim() || 'Untitled deck';
  if (storeDeck(builder.id, name, builder.cards) == null) return;
  builder = null;
  show('deck');
  checkAch();   // a finished deck of your own earns Deck Builder
}

// ---------- packs ----------

function renderPacks(cards) {
  $('packCrowns').textContent = `${save.crowns} crowns`;
  // One button per set: you pick which set's pack to open (owner's choice).
  $('packButtons').innerHTML = Object.entries(SETS).map(([set, s]) =>
    `<button class="big primary" data-set="${set}" ${save.crowns < PACK_PRICE ? 'disabled' : ''}>
      ${esc(s.name)} pack<small>${PACK_PRICE} crowns · ${cardsOfSet(set).length} cards in the set</small></button>`).join('');
  if (cards) {
    $('packReveal').innerHTML = cards.map((id, i) =>
      `<div class="flip" style="animation-delay:${i * 140}ms">${owned(id) === cards.filter(c => c === id).length ? '<span class="newbadge">NEW</span>' : ''}${cardHtml(id)}</div>`).join('');
  } else if (save.crowns < PACK_PRICE) {
    $('packReveal').innerHTML = `<p class="note">Win matches to earn more crowns: ${REWARD_WIN} for a win, ${REWARD_LOSS} for a loss, plus ${REWARD_ROUND} for each round you take.</p>`;
  }
}

// ---------- achievements ----------

function renderAchievements() {
  $('achCount').textContent = `${achEarnedCount()}/${ACHIEVEMENTS.length} earned · ${achCrownsEarned()} crowns`;
  let html = '';
  for (const [group, title] of Object.entries(ACH_GROUPS)) {
    html += `<h3>${title}</h3><div class="ach-row">`;
    for (const a of ACHIEVEMENTS.filter(a => a.group === group)) {
      const got = earned[a.id];
      // Counting ones show how far along you are, like "3/5".
      const prog = !got && a.progress ? a.progress() : null;
      html += `<div class="ach${got ? ' got' : ''}">
        <div class="ach-top"><b>${esc(a.name)}</b><span class="ach-crowns">+${a.crowns}</span></div>
        <p>${esc(a.desc)}</p>
        <p class="ach-state">${got ? `Earned ${esc(got)}` : prog ? `${Math.min(prog[0], prog[1])}/${prog[1]}` : 'Not yet'}</p>
      </div>`;
    }
    html += '</div>';
  }
  $('achList').innerHTML = html;
}

// Check for new achievements and pop up each one. Called after anything
// that could earn one: a move, the end of a round, a pack, a deck change.
function checkAch() {
  const fresh = checkAchievements(S);
  if (!fresh.length) return;
  for (const a of fresh) toast(`<b>Achievement: ${esc(a.name)}</b><span>+${a.crowns} crowns</span>`);
  // Show the new crown total wherever it's on screen.
  $('crownsTop').textContent = save.crowns;
  if (currentScreen === 'title') renderTitle();
  if (currentScreen === 'packs') {
    $('packCrowns').textContent = `${save.crowns} crowns`;
    for (const b of document.querySelectorAll('#packButtons button')) b.disabled = save.crowns < PACK_PRICE;
  }
  if (currentScreen === 'ach') renderAchievements();
}

// A pop-up in the corner that disappears by itself after a few seconds.
function toast(html) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

// ---------- a match ----------

let matchToken = 0;   // changes when a match starts or is left, so an old bot timer stops

function startMatch() {
  if (deckProblem()) return;
  S = newMatch(playableDeck(), botDeck());
  S.players[1].counter = botStrength();   // how hard the bot counters your board
  matchToken++;
  Object.assign(ui, { sel: null, discard: null, hover: null, busy: false, passArm: false });
  $('roundOver').hidden = true;
  show('match');
  afterMove();
}

function quitMatch() {
  matchToken++;
  S = null;
  ui.busy = false;
  $('roundOver').hidden = true;
  show('title');
}

// Call after every move: decides what happens next, then redraws.
function afterMove() {
  if (!S) return;
  ui.passArm = false;
  // Your planning is over (for example you hit 0 coins): hand the turn on.
  if (S.phase === 'planning' && S.turn === 0 && S.players[0].done) endPlanningTurn(S);
  // Throw away a selection that no longer makes sense.
  if (ui.sel && ui.sel.kind === 'hand' && (S.phase !== 'planning' || S.players[0].hand[ui.sel.i] == null)) ui.sel = null;
  if (ui.sel && ui.sel.kind === 'bcard' && (S.phase !== 'battle' || S.players[0].battleCards[ui.sel.i] == null)) ui.sel = null;
  if (ui.sel && ui.sel.kind === 'unit' && !S.units.some(u => u.uid === ui.sel.uid)) ui.sel = null;

  renderMatch();
  if (S.phase === 'roundOver' || S.phase === 'matchOver') { showRoundOver(); return; }
  checkAch();
  if (S.turn === 1 && !ui.busy) runBot();
}

// The bot plays one step at a time, with a pause in between.
function runBot() {
  ui.busy = true;
  ui.sel = null;
  const token = matchToken;
  const tick = () => {
    if (token !== matchToken || !S) return;
    if (S.turn !== 1 || (S.phase !== 'planning' && S.phase !== 'battle')) {
      ui.busy = false;
      afterMove();
      return;
    }
    const phase = S.phase;
    const acted = phase === 'planning' ? botPlanStep(S, 1) : botBattleStep(S, 1);
    // Only end the bot's turn if the step didn't already move the game on
    // (passing can start the battle, and the bot may move first in it).
    if (S.turn === 1 && S.phase === phase) {
      if (S.phase === 'planning' && (!acted || S.players[1].done)) endPlanningTurn(S);
      else if (S.phase === 'battle' && !acted) endBattleTurn(S);
    }
    renderMatch();
    checkAch();   // your units can earn some during the bot's turn too (an Ice Giant falling to fire)
    setTimeout(tick, BOT_STEP_MS);
  };
  renderMatch();
  setTimeout(tick, BOT_STEP_MS);
}

function showRoundOver() {
  const over = S.phase === 'matchOver';
  const w = S.roundWinner;
  $('roTitle').textContent = over ? (S.winner === 0 ? 'You win the match!' : 'The bot wins the match')
    : w == null ? 'Draw' : w === 0 ? 'You win the round!' : 'The bot wins the round';
  let text = `${S.roundWhy} Score: you ${S.score[0]}, bot ${S.score[1]}.`;
  if (w == null && !over) text += ' Nobody gets a point.';
  // The reward is paid once, even if this screen is drawn again.
  if (over && S.reward == null) S.reward = matchReward(S);
  if (over) text += ` You earned ${S.reward} crowns.`;
  $('roText').textContent = text;
  checkAch();   // after the reward, so a match win counts for Victory and Veteran
  $('roTitle').className = over || w != null ? (w === 0 || S.winner === 0 ? 'good' : 'bad') : '';
  $('btnNext').textContent = over ? 'Play again' : 'Next round';
  $('roundOver').hidden = false;
  $('crownsTop').textContent = save.crowns;
  $('btnNext').focus();
}

function nextRound() {
  $('roundOver').hidden = true;
  if (S.phase === 'matchOver') { startMatch(); return; }
  startRound(S);
  ui.sel = null;
  afterMove();
}
