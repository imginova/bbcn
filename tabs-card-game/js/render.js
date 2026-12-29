/* =====================================================================
   render.js: draws the match (and cards anywhere) onto the page.

   It reads the match state S (rules.js) and `ui` (what you've
   selected), and never changes the rules. Everything is rebuilt from
   scratch after each move, which is simple and fast enough for a
   12 × 8 board.
   ===================================================================== */

// What you have selected or are pointing at. Not part of the rules.
//   sel      null, { kind: 'hand', i }, { kind: 'unit', uid } or { kind: 'bcard', i }
//   discard  for Social Pressure: a Set of hand positions you picked to throw away
//   hover    the board tile under the mouse, { x, y }, for previews
//   busy     true while the bot is taking its turn
const ui = { sel: null, discard: null, hover: null, busy: false, passArm: false };

let S = null;   // the current match (made by startMatch in screens.js)

// ---------- one card ----------

function statLine(c, u) {
  const hp = u ? `${u.hp}/${u.maxHp}` : c.hp;
  const atk = u ? u.atk : c.atk;
  const spd = u ? u.spd : c.spd;
  const shield = (u ? u.shield : c.shield)
    ? `<span class="st sh">${(u ? u.shieldHp : (typeof c.shield === 'number' ? c.shield : null)) ?? '∞'} shield</span>` : '';
  return `<div class="stats">
    <span class="st"><b>${hp}</b> HP</span><span class="st"><b>${atk}</b> ATK</span>
    <span class="st"><b>${spd}</b> SPD</span><span class="st"><b>${c.range}</b> RNG</span>${shield}
  </div><div class="dmg">${atk > 0 ? DMG_NAME[u ? u.dmg : c.dmg] + ' damage' : 'no attack'}${c.w > 1 || c.h > 1 ? ` · ${c.w}×${c.h} tiles` : ''}</div>`;
}

// The HTML for a card. `extra` adds classes, like 'small' or 'off'.
function cardHtml(id, extra = '') {
  const c = CARDS[id];
  const cost = c.cost === 0 ? 'Free' : c.cost;
  return `<div class="card r-${c.rarity} ${extra}">
    <div class="c-top"><span class="c-cost">${cost}</span><span class="c-rar">${RARITY_NAME[c.rarity]}</span></div>
    <div class="c-name">${esc(c.name)}</div>
    <div class="c-type">${TYPE_NAME[c.type]}${c.added ? ' · new' : ''}</div>
    <div class="c-set">${SETS[c.set].short}</div>
    ${c.type === 'unit' ? statLine(c) : ''}
    ${c.text ? `<div class="c-text">${esc(c.text)}</div>` : ''}
  </div>`;
}

// ---------- the match screen ----------

function renderMatch() {
  if (!S) return;
  renderStatus();
  renderBoard();
  renderHand();
  renderDetail();
  renderLog();
  renderButtons();
}

const myTurn = () => S && S.turn === 0 && !ui.busy && (S.phase === 'planning' || S.phase === 'battle');

function renderStatus() {
  const [me, bot] = S.players;
  const phase = { planning: 'Planning', battle: 'Battle', roundOver: 'Round over', matchOver: 'Match over' }[S.phase];
  const whose = S.phase === 'planning' || S.phase === 'battle' ? (S.turn === 0 ? 'Your turn' : "Bot's turn") : '';
  const side = (p, pi) => {
    const bits = [];
    if (S.phase === 'planning') {
      bits.push(`<span class="coin">${p.coins}</span>`);
      // Which of its 12 planning turns this player is on.
      if (!p.done && p.planTurns > 0) bits.push(`turn ${Math.min(p.planTurns, PLAN_TURN_CAP)}/${PLAN_TURN_CAP}`);
      if (pi === 0 && S.turn === 0 && !p.done) bits.push(`${p.actions} action${p.actions === 1 ? '' : 's'} left`);
      if (pi === 1) bits.push(`${p.hand.length} in hand`);
      if (p.done) bits.push('done');
    }
    bits.push(`${p.battleCards.length} battle card${p.battleCards.length === 1 ? '' : 's'}`);
    if (S.phase !== 'planning') bits.push(`${unitsOf(S, pi).length} units`);
    return `<div class="side-chip t${pi}"><b>${pi === 0 ? 'You' : 'Bot'}</b> ${bits.join(' · ')}</div>`;
  };
  $('status').innerHTML = `
    <div class="st-main"><span class="round">Round ${S.round}</span>
      <span class="score"><span class="t0">${S.score[0]}</span>–<span class="t1">${S.score[1]}</span></span>
      <span class="phase ph-${S.phase}">${phase}</span><span class="whose">${whose}</span>
      ${S.phase === 'battle' ? `<span class="nodmg" title="The battle is a draw after ${BATTLE_TURN_LIMIT} turns">Turn ${S.battleTurns + 1}/${BATTLE_TURN_LIMIT}</span>
        <span class="nodmg" title="${NO_DAMAGE_LIMIT} turns in a row with no damage is a draw">No damage ${S.noDamage}/${NO_DAMAGE_LIMIT}</span>` : ''}
    </div>
    <div class="st-sides">${side(me, 0)}${side(bot, 1)}</div>`;
}

// Which tiles and units light up, based on what's selected.
function highlights() {
  const h = { tiles: new Set(), area: new Set(), targets: new Set(), selUid: null };
  if (!S) return h;
  const sel = ui.sel;
  if (sel && sel.kind === 'unit') h.selUid = sel.uid;
  if (!myTurn() || !sel) return h;
  const me = S.players[0];

  if (S.phase === 'planning' && sel.kind === 'hand' && canPlay(S, 0, sel.i)) {
    const id = me.hand[sel.i], c = CARDS[id];
    if (c.type === 'unit' || c.place) {
      const size = c.place || c;   // the Wall's size, or the unit's
      for (const t of planTargets(S, 0, id)) h.tiles.add(t.x + ',' + t.y);
      if (ui.hover && h.tiles.has(ui.hover.x + ',' + ui.hover.y)) {
        for (let i = 0; i < size.w; i++) for (let j = 0; j < size.h; j++) h.area.add((ui.hover.x + i) + ',' + (ui.hover.y + j));
      }
    }
  }
  if (S.phase === 'battle' && sel.kind === 'unit') {
    const u = S.units.find(v => v.uid === sel.uid);
    if (u && u.owner === 0) {
      // Light up every tile the unit could end up covering (big units cover several).
      for (const key of moveTargets(S, u).keys()) {
        const [x, y] = key.split(',').map(Number);
        for (let i = 0; i < u.w; i++) for (let j = 0; j < u.h; j++) h.tiles.add((x + i) + ',' + (y + j));
      }
      for (const t of attackTargets(S, u)) h.targets.add(t.uid);
    }
  }
  if (S.phase === 'battle' && sel.kind === 'bcard' && canPlayBattle(S, 0) && ui.hover) {
    for (const [x, y] of cardArea(me.battleCards[sel.i], ui.hover.x, ui.hover.y)) h.area.add(x + ',' + y);
  }
  // Chickenification: every enemy unit is a target.
  if (S.phase === 'battle' && sel.kind === 'bcard' && me.battleCards[sel.i] === 'chickenification' && canPlayBattle(S, 0)) {
    for (const u of unitsOf(S, 1)) h.targets.add(u.uid);
  }
  return h;
}

function renderBoard() {
  const h = highlights();
  const aiming = myTurn() && ui.sel && ui.sel.kind === 'bcard' && canPlayBattle(S, 0);
  let cells = '';
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const key = x + ',' + y;
    const cls = ['cell', (x + y) % 2 ? 'alt' : ''];
    if (S.phase === 'planning' && x < ZONE_W) cls.push('zone0');
    if (S.phase === 'planning' && x >= BOARD_W - ZONE_W) cls.push('zone1');
    if (h.tiles.has(key) || aiming) cls.push('can');
    if (h.area.has(key)) cls.push('area');
    if (S.fires.some(f => x >= f.x && x < f.x + 3 && y >= f.y && y < f.y + 3)) cls.push('fire');
    // The 3×3 a Dark Peasant protects, tinted in its side's color.
    const dp = S.units.find(u => u.id === 'dark_peasant' && gap(u, { x, y, w: 1, h: 1 }) <= ab('dark_peasant').reach);
    if (dp) cls.push('guard' + dp.owner);
    cells += `<div class="${cls.join(' ')}" data-x="${x}" data-y="${y}"></div>`;
  }
  const pct = (n, of) => (n / of * 100) + '%';
  let units = '';
  for (const u of S.units) {
    const c = CARDS[u.id];
    const acts = S.phase === 'battle' && u.owner === S.turn && (u.moveLeft > 0 || attackTargets(S, u).length > 0);
    const cls = ['unit', 't' + u.owner, u.w > 1 || u.h > 1 ? 'big' : '',
      h.selUid === u.uid ? 'sel' : '', h.targets.has(u.uid) ? 'target' : '',
      S.phase === 'battle' && u.owner === 0 && S.turn === 0 && !acts ? 'spent' : '', u.form ? 'super' : ''];
    const tag = u.form === 'super' ? 'SUP' : c.tag;
    const hpPct = Math.max(0, u.hp / u.maxHp * 100);
    units += `<button class="${cls.join(' ')}" data-uid="${u.uid}" aria-label="${esc((u.owner ? "Bot's " : 'Your ') + c.name)}"
      style="left:${pct(u.x, BOARD_W)};top:${pct(u.y, BOARD_H)};width:${pct(u.w, BOARD_W)};height:${pct(u.h, BOARD_H)}">
      <span class="u-tag">${tag}</span>${u.shield ? '<span class="u-sh" title="Shield"></span>' : ''}
      <span class="u-hp">${u.hp}</span><span class="u-bar"><i style="width:${hpPct}%"></i></span>
    </button>`;
  }
  // Walls (from the Wall card): they can't be clicked or broken.
  const walls = (S.walls || []).map(w => `<div class="wall" title="Wall"
    style="left:${pct(w.x, BOARD_W)};top:${pct(w.y, BOARD_H)};width:${pct(w.w, BOARD_W)};height:${pct(w.h, BOARD_H)}"></div>`).join('');
  units = walls + units;
  let fx = '';
  for (const f of S.fx) {
    fx += `<span class="fx fx-${f.kind}" style="left:${pct(f.x + (f.w || 1) / 2, BOARD_W)};top:${pct(f.y, BOARD_H)}">${f.text}</span>`;
  }
  S.fx = [];
  $('board').innerHTML = cells + units + fx;
}

function renderHand() {
  const me = S.players[0];
  const battle = S.phase === 'battle';
  const list = battle ? me.battleCards : me.hand;
  $('handLabel').textContent = battle ? 'Your battle cards' : `Your hand (${me.hand.length}) · deck ${me.deck.length}`;
  if (!list.length) {
    $('hand').innerHTML = `<p class="empty">${battle ? 'No battle cards. Buy them during planning.' : 'Your hand is empty.'}</p>`;
    return;
  }
  $('hand').innerHTML = list.map((id, i) => {
    const sel = ui.sel && ui.sel.kind === (battle ? 'bcard' : 'hand') && ui.sel.i === i;
    // canPlay already checks whose turn it is (Quick Draw works on the bot's turn too).
    const playable = battle ? canPlayBattle(S, 0) && myTurn() : canPlay(S, 0, i);
    const disc = ui.discard && ui.discard.has(i);
    return `<button class="cardbtn${sel ? ' sel' : ''}${disc ? ' disc' : ''}" data-${battle ? 'bcard' : 'hand'}="${i}">
      ${cardHtml(id, 'small' + (playable ? '' : ' off'))}</button>`;
  }).join('');
}

// The panel on the side: the selected card or unit, and what to do next.
function renderDetail() {
  const me = S.players[0];
  const sel = ui.sel;
  let html = '';
  if (sel && sel.kind === 'unit') {
    const u = S.units.find(v => v.uid === sel.uid);
    if (!u) { ui.sel = null; return renderDetail(); }
    const c = CARDS[u.id];
    html = `<div class="unitcard t${u.owner}"><div class="uc-name">${u.owner ? "Bot's" : 'Your'} ${esc(u.form ? 'Super Peasant' : c.name)}</div>
      ${statLine(u.form ? { ...c, range: u.range } : c, u)}${c.text ? `<div class="c-text">${esc(c.text)}</div>` : ''}</div>`;
    if (S.phase === 'battle' && u.owner === 0 && myTurn()) {
      const atk = attackTargets(S, u).length, mv = u.moveLeft;
      html += `<p class="hint">${mv > 0 ? `Can move ${mv} tile${mv > 1 ? 's' : ''} (blue). ` : u.held ? "Frozen in time: it can't move this turn. " : ''}${atk ? 'Click a red-ringed enemy to attack.' :
        u.attacked ? 'Already attacked this turn.' : u.cool > 0 ? `Reloading: ${u.cool} more turn${u.cool > 1 ? 's' : ''}.` : u.atk <= 0 ? "Doesn't attack." : 'No enemy in range (walls block arrows and bullets).'}</p>`;
    }
  } else if (sel && sel.kind === 'hand' && me.hand[sel.i] != null) {
    const id = me.hand[sel.i], c = CARDS[id];
    html = cardHtml(id, 'big');
    if (!myTurn() && !canPlay(S, 0, sel.i)) html += `<p class="hint">Wait for your turn.</p>`;
    else if (!canPlay(S, 0, sel.i)) {
      html += `<p class="hint warn">${c.cost > me.coins ? `You need ${c.cost} coins.` : me.actions <= 0 && usesAction(id) ? 'No actions left this turn.' :
        c.type === 'unit' ? 'No room left in your zone.' : 'There is nothing to use it on.'}</p>`;
    } else if (c.type === 'unit') html += `<p class="hint">Click a highlighted tile in your zone (left) to place it.</p>`;
    else if (c.place) html += `<p class="hint">Click a highlighted tile between the two zones to build it there.</p>`;
    else if (id === 'social_pressure') {
      const n = ui.discard ? ui.discard.size : 0;
      html += ui.discard
        ? `<p class="hint">Click the cards to throw away, then confirm. The bot throws away the same number at random.</p>
           <button id="btnPlayCard" class="big">Discard ${n} and play</button>`
        : `<button id="btnPlayCard" class="big">Choose cards to discard</button>`;
    } else html += `<button id="btnPlayCard" class="big">Play${c.cost ? ` for ${c.cost} coins` : ''}</button>`;
  } else if (sel && sel.kind === 'bcard' && me.battleCards[sel.i] != null) {
    const id = me.battleCards[sel.i];
    html = cardHtml(id, 'big');
    if (!canPlayBattle(S, 0) || !myTurn()) html += `<p class="hint">You can play ${BATTLE_CARDS_PER_TURN} battle card per turn, on your turn.</p>`;
    else if (CARDS[id].aim === false) html += `<button id="btnPlayBattle" class="big">Play it</button>`;
    else if (id === 'chickenification') html += `<p class="hint">Click an enemy unit (red ring) to turn it into a Chicken.</p>`;
    else html += `<p class="hint">Click the board to aim it. The yellow tiles ${id === 'holy_light' ? 'get healed' : 'get hit'}.</p>`;
  } else {
    html = `<p class="hint">${hintFor()}</p>`;
  }
  $('detail').innerHTML = html;
}

function hintFor() {
  if (S.phase === 'roundOver' || S.phase === 'matchOver') return 'The round is over.';
  if (!myTurn()) return 'The bot is thinking…';
  if (S.phase === 'planning') return 'Click a card in your hand to see it, then play it. Units go in your zone on the left. Units are shown to the bot; battle cards stay secret.';
  return 'Click one of your units to move it (blue tiles) and attack (red rings). Click a battle card to aim it. Then end your turn.';
}

function renderLog() {
  $('log').innerHTML = S.log.slice(-40).reverse()
    .map(l => `<li class="${l.who == null ? 'sys' : 't' + l.who}">${esc(l.text)}</li>`).join('');
}

function renderButtons() {
  const yours = myTurn();
  $('btnEnd').disabled = !yours;
  $('btnPass').hidden = S.phase !== 'planning';
  $('btnPass').disabled = !yours;
  $('btnPass').textContent = ui.passArm ? 'Sure? Pass' : 'Pass';
  $('btnEnd').classList.toggle('nudge', yours && S.phase === 'planning' && planningTurnStuck(S));
}
