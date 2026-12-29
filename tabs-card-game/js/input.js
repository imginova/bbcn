/* =====================================================================
   input.js: every click and key.

   Most clicks go through one listener on a parent element ("event
   delegation"): the board, the hand and the card list are redrawn
   after every move, so instead of a listener on each tile or card,
   the parent checks which one was clicked using its data-... attributes.
   ===================================================================== */

// ---------- menus ----------

$('btnPlay').addEventListener('click', startMatch);
$('btnDeck').addEventListener('click', () => show('deck'));
$('btnColl').addEventListener('click', () => show('coll'));

// Collection filters.
$('collSet').addEventListener('click', e => {
  const chip = e.target.closest('[data-set]');
  if (chip) { collView.set = chip.dataset.set; renderCollection(); }
});
$('collShow').addEventListener('click', e => {
  const chip = e.target.closest('[data-show]');
  if (chip) { collView.show = chip.dataset.show; renderCollection(); }
});
$('collSearch').addEventListener('input', () => { collView.q = $('collSearch').value; renderCollection(); });
$('btnPacks').addEventListener('click', () => { $('packReveal').innerHTML = ''; show('packs'); });
$('btnAch').addEventListener('click', () => show('ach'));
$('btnHow').addEventListener('click', () => { $('howto').hidden = false; $('btnHowClose').focus(); });
$('btnHowClose').addEventListener('click', () => { $('howto').hidden = true; });
$('btnMenu').addEventListener('click', () => (currentScreen === 'match' ? quitMatch() : show('title')));
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => show('title')));

$('packButtons').addEventListener('click', e => {
  const btn = e.target.closest('[data-set]');
  if (!btn || btn.disabled) return;
  const cards = openPack(btn.dataset.set);
  if (cards) { $('crownsTop').textContent = save.crowns; renderPacks(cards); checkAch(); }
});

// ---------- decks ----------

// The deck tiles: Edit, Make active, Copy, Delete (two clicks), New deck.
$('deckTiles').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;
  const { edit, use, copy, del } = btn.dataset;
  if (btn.dataset.new != null) { openBuilder(null); return; }
  if (edit) { openBuilder(edit); return; }
  if (use) setActiveDeck(use);
  if (copy) { const d = deckById(copy); storeDeck(null, (d.name + ' copy').slice(0, 24), d.cards); }
  if (del) {
    if (deckDelArm !== del) { deckDelArm = del; renderDecks(); return; }
    deleteDeck(del);
  }
  deckDelArm = null;
  renderDecks();
});

// ---------- the deck builder ----------

$('bGrid').addEventListener('click', e => {
  const card = e.target.closest('[data-add]');
  if (card) builderAdd(card.dataset.add);
});
$('bList').addEventListener('click', e => {
  const row = e.target.closest('[data-remove]');
  if (row) builderRemove(row.dataset.remove);
});
$('bSet').addEventListener('click', e => {
  const chip = e.target.closest('[data-set]');
  if (chip) { builder.set = chip.dataset.set; builderChanged(false); }
});
$('bRarity').addEventListener('click', e => {
  const chip = e.target.closest('[data-rar]');
  if (chip) { builder.rarity = chip.dataset.rar; builderChanged(false); }
});
$('bType').addEventListener('click', e => {
  const chip = e.target.closest('[data-type]');
  if (chip) { builder.type = chip.dataset.type; builderChanged(false); }
});
$('bSearch').addEventListener('input', () => { builder.q = $('bSearch').value; builderChanged(false); });
$('bMissing').addEventListener('change', () => { builder.missing = $('bMissing').checked; builderChanged(false); });
$('bName').addEventListener('input', () => { if (builder) builder.dirty = true; });
$('bStarter').addEventListener('click', builderStarter);
$('bSave').addEventListener('click', builderSave);
// Clear and Cancel (with changes) need a second click, so nothing is lost by accident.
$('bClear').addEventListener('click', () => {
  if (!builder.clearArm) { builder.clearArm = true; renderBuilder(); return; }
  builder.cards = [];
  builderChanged(true);
});
$('bCancel').addEventListener('click', () => {
  if (builder.dirty && !builder.cancelArm) { builder.cancelArm = true; renderBuilder(); return; }
  builder = null;
  show('deck');
});

// ---------- the match ----------

$('btnNext').addEventListener('click', nextRound);
$('btnQuit').addEventListener('click', quitMatch);

$('btnEnd').addEventListener('click', () => {
  if (!myTurn()) return;
  ui.sel = null;
  ui.discard = null;
  if (S.phase === 'planning') endPlanningTurn(S);
  else endBattleTurn(S);
  afterMove();
});

// Pass needs two clicks, so you can't end your planning by accident.
$('btnPass').addEventListener('click', () => {
  if (!myTurn() || S.phase !== 'planning') return;
  if (!ui.passArm) { ui.passArm = true; renderButtons(); return; }
  ui.sel = null;
  passPlanning(S, 0);
  afterMove();
});

// Cards in your hand (planning) or your battle cards (battle).
$('hand').addEventListener('click', e => {
  const btn = e.target.closest('.cardbtn');
  if (!btn || !S) return;
  if (btn.dataset.hand != null) {
    const i = Number(btn.dataset.hand);
    // Choosing cards for Social Pressure: clicks toggle them.
    if (ui.discard && ui.sel && ui.sel.kind === 'hand' && i !== ui.sel.i) {
      ui.discard.has(i) ? ui.discard.delete(i) : ui.discard.add(i);
    } else {
      ui.discard = null;
      ui.sel = ui.sel && ui.sel.kind === 'hand' && ui.sel.i === i ? null : { kind: 'hand', i };
    }
  } else {
    const i = Number(btn.dataset.bcard);
    ui.sel = ui.sel && ui.sel.kind === 'bcard' && ui.sel.i === i ? null : { kind: 'bcard', i };
  }
  ui.passArm = false;
  renderMatch();
});

// The Play button in the side panel (cards that need no target).
$('detail').addEventListener('click', e => {
  // Battle cards you don't aim (Time Dilation, Hands of Fate, Cursed Sword).
  if (e.target.id === 'btnPlayBattle' && S && ui.sel && ui.sel.kind === 'bcard' && myTurn()) {
    aimBattleCard(0, 0);
    return;
  }
  // No myTurn() check here: Quick Draw can be played on the bot's turn, and
  // playCard refuses anything that isn't allowed right now.
  if (e.target.id !== 'btnPlayCard' || !S || !ui.sel || ui.sel.kind !== 'hand') return;
  const id = S.players[0].hand[ui.sel.i];
  if (id === 'social_pressure' && !ui.discard) { ui.discard = new Set(); renderMatch(); return; }
  playCard(S, 0, ui.sel.i, {}, ui.discard ? [...ui.discard] : []);
  ui.sel = null;
  ui.discard = null;
  afterMove();
});

// The board: tiles and units.
$('board').addEventListener('click', e => {
  if (!S) return;
  const unitEl = e.target.closest('.unit'), cell = e.target.closest('.cell');
  const yours = myTurn();
  const sel = ui.sel;

  if (unitEl) {
    const u = S.units.find(v => v.uid === Number(unitEl.dataset.uid));
    if (!u) return;
    // Attack with the selected unit.
    if (yours && S.phase === 'battle' && sel && sel.kind === 'unit' && u.owner === 1) {
      const me = S.units.find(v => v.uid === sel.uid);
      if (me && attackTargets(S, me).includes(u)) { attack(S, me.uid, u.uid); afterMove(); return; }
    }
    // A battle card can be aimed at a unit's tile too.
    if (yours && sel && sel.kind === 'bcard' && canPlayBattle(S, 0) && CARDS[S.players[0].battleCards[sel.i]].aim !== false) {
      aimBattleCard(u.x, u.y);
      return;
    }
    ui.sel = sel && sel.kind === 'unit' && sel.uid === u.uid ? null : { kind: 'unit', uid: u.uid };
    renderMatch();
    return;
  }
  if (!cell || !yours) return;
  const x = Number(cell.dataset.x), y = Number(cell.dataset.y);
  if (S.phase === 'planning' && sel && sel.kind === 'hand') {
    const id = S.players[0].hand[sel.i];
    // Units, and cards placed on a tile (the Wall).
    if ((CARDS[id].type === 'unit' || CARDS[id].place) && playCard(S, 0, sel.i, { x, y })) {
      ui.sel = null;
      afterMove();
    }
    return;
  }
  if (S.phase === 'battle' && sel && sel.kind === 'unit') {
    // Any tile the unit would cover works, so big units can move one step
    // down or right (see moveCovering in rules.js).
    const u = S.units.find(v => v.uid === sel.uid);
    const to = u && moveCovering(S, u, x, y);
    if (to && moveUnit(S, sel.uid, to.x, to.y)) afterMove();
    return;
  }
  if (S.phase === 'battle' && sel && sel.kind === 'bcard' && CARDS[S.players[0].battleCards[sel.i]].aim !== false) aimBattleCard(x, y);
});

function aimBattleCard(x, y) {
  if (playBattleCard(S, 0, ui.sel.i, x, y)) {
    ui.sel = null;
    afterMove();
  }
}

// Hovering the board shows where a unit or a battle card would land.
$('board').addEventListener('pointermove', e => {
  if (!S || !ui.sel || ui.sel.kind === 'unit') return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const cell = el && el.closest('.cell');
  const unitEl = el && el.closest('.unit');
  let spot = null;
  if (cell) spot = { x: Number(cell.dataset.x), y: Number(cell.dataset.y) };
  else if (unitEl) {
    const u = S.units.find(v => v.uid === Number(unitEl.dataset.uid));
    if (u) spot = { x: u.x, y: u.y };
  }
  if (spot && ui.hover && spot.x === ui.hover.x && spot.y === ui.hover.y) return;
  ui.hover = spot;
  renderBoard();
});
$('board').addEventListener('pointerleave', () => { ui.hover = null; if (S) renderBoard(); });

// ---------- keys ----------

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('howto').hidden) { $('howto').hidden = true; return; }
  if (currentScreen === 'match' && S) { ui.sel = null; ui.discard = null; ui.passArm = false; renderMatch(); }
});
