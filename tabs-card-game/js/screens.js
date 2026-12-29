/* =====================================================================
   screens.js: switching screens, and the flow of a match.

   Screens: title, collection & deck, packs, achievements, match. Only one is shown
   at a time (the others have the `hidden` attribute). The match flow
   lives here too: after every move, `afterMove()` decides what happens
   next (the bot's turn, the end of a round...).
   ===================================================================== */

let currentScreen = 'title';

function show(name) {
  currentScreen = name;
  for (const s of ['title', 'deck', 'packs', 'ach', 'match']) $('scr-' + s).hidden = s !== name;
  $('btnMenu').hidden = name === 'title';
  $('crownsTop').textContent = save.crowns;
  if (name === 'title') renderTitle();
  if (name === 'deck') renderDeck();
  if (name === 'packs') renderPacks();
  if (name === 'ach') renderAchievements();
  window.scrollTo(0, 0);
}

function renderTitle() {
  const { wins, losses } = save.stats;
  const problem = deckProblem();
  $('titleNote').textContent = problem
    ? problem + ' Fix it in Collection & deck.'
    : `Record: ${wins} win${wins === 1 ? '' : 's'}, ${losses} loss${losses === 1 ? '' : 'es'}. You have ${save.crowns} crowns.`;
  $('btnPlay').disabled = !!problem;
}

// ---------- collection & deck ----------

function renderDeck() {
  const n = save.deck.length;
  $('deckCount').textContent = `Deck: ${n}/${DECK_MAX}`;
  $('deckProblem').textContent = deckProblem();
  let html = '';
  for (const r of RARITIES.filter(r => r !== 'token')) {
    const ids = SET_CARDS.filter(id => CARDS[id].rarity === r);
    html += `<h3 class="r-head r-${r}">${RARITY_NAME[r]}${r === 'legendary' ? ` <small>max ${LEGEND_MAX} per deck</small>` : ''}</h3><div class="coll-row">`;
    for (const id of ids) {
      const have = owned(id), used = inDeck(id), max = Math.min(have, copyLimit(id));
      html += `<div class="coll-item${have ? '' : ' missing'}">
        ${cardHtml(id, have ? '' : 'off')}
        <div class="coll-ctrl">
          <span>${have ? `Own ${have} · deck <b>${used}</b>/${max}` : 'Not found yet'}</span>
          <span class="pm"><button data-minus="${id}" ${used ? '' : 'disabled'} aria-label="Remove ${esc(CARDS[id].name)}">−</button>
          <button data-plus="${id}" ${used < max && n < DECK_MAX ? '' : 'disabled'} aria-label="Add ${esc(CARDS[id].name)}">+</button></span>
        </div></div>`;
    }
    html += '</div>';
  }
  $('collList').innerHTML = html;
}

// ---------- packs ----------

function renderPacks(cards) {
  $('packCrowns').textContent = `${save.crowns} crowns`;
  $('btnOpen').disabled = save.crowns < PACK_PRICE;
  $('btnOpen').textContent = `Open a pack (${PACK_PRICE} crowns)`;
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
  if (currentScreen === 'packs') { $('packCrowns').textContent = `${save.crowns} crowns`; $('btnOpen').disabled = save.crowns < PACK_PRICE; }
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
