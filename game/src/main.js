// Lanternfall Duel — boot and orchestration. Owns the live game state and
// the transient UI state, turns rules events into animation/sound, runs
// the Keeper's turn as a readable sequence, and wires input to actions.

import { SUITS } from './config.js';
import {
  createGame, beginTurn, playCard, attack, validTargets, canPlay, mulligan, pushLog,
} from './state.js';
import { choosePlay, chooseAttack, keeperIntent } from './ai.js';
import { render } from './render.js';
import { initEffects, floatText, burst, lanternConfetti, lunge, shake } from './effects.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { bindInput } from './input.js';
import { SHOTS } from './shots.js';

const root = document.getElementById('app');
const statusEl = document.getElementById('status');
initEffects(document.getElementById('fx'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let g = createGame();
const ui = {
  selectedHand: null,
  selectedAttacker: null,
  targetCursor: null,
  helpOpen: false,
  muted: false,
  busy: false,
  banner: null,
  justPlayed: null,
  intent: '',
  best: loadBest(),
};
let intentOverride = null;

function loadBest() {
  try {
    const raw = localStorage.getItem('lanternfall-best');
    if (!raw) return '';
    const b = JSON.parse(raw);
    if (!b.wins) return '';
    return `${b.wins} win${b.wins === 1 ? '' : 's'} · fastest win ${b.fastest} turns`;
  } catch { return ''; }
}

function saveBest() {
  try {
    const raw = localStorage.getItem('lanternfall-best');
    const b = raw ? JSON.parse(raw) : { wins: 0, fastest: 999 };
    b.wins += 1;
    b.fastest = Math.min(b.fastest, g.stats.turns);
    localStorage.setItem('lanternfall-best', JSON.stringify(b));
  } catch { /* storage may be blocked when hosted; the game plays on */ }
  ui.best = loadBest();
}

function draw() {
  ui.intent = intentOverride || keeperIntent(g) || g.intent || '';
  render(root, g, ui);
  statusEl.textContent = ui.intent;
}

function showBanner(text, kind = 'turn') {
  ui.banner = { text, kind };
  draw();
  setTimeout(() => { if (ui.banner && ui.banner.text === text) { ui.banner = null; draw(); } }, 1500);
}

const boardEl = (uid) => root.querySelector(`[data-board-uid="${uid}"]`);
const heroEl = (who) => root.querySelector(`[data-hero="${who}"]`);
const handEl = (uid) => root.querySelector(`[data-hand-uid="${uid}"]`);
const rectOf = (el) => (el ? el.getBoundingClientRect() : null);
const atRect = (rect) => (rect ? { getBoundingClientRect: () => rect } : null);

// Turn rules events into floating numbers, bursts, shakes, and sound.
// preRects maps card uid -> rect captured before the re-render, so damage
// numbers still land where a dying minion stood.
function presentEvents(events, preRects = new Map()) {
  for (const ev of events) {
    if (ev.type === 'play') {
      const el = boardEl(ev.card.uid);
      if (ev.chained) { sfx.chain(ev.chainCount); floatText(el, `CHAIN ×${ev.chainCount} +1/+1`, 'chain'); }
      else sfx.play();
      burst(el, SUITS[ev.card.suit].color, ev.chained ? 16 : 9);
    } else if (ev.type === 'spark') {
      sfx.spark();
      floatText(heroEl(ev.target), `-${ev.amount}`, 'damage');
      shake(heroEl(ev.target));
    } else if (ev.type === 'heal' && ev.amount > 0) {
      sfx.heal();
      floatText(heroEl(ev.who), `+${ev.amount}`, 'heal');
    } else if (ev.type === 'damage') {
      floatText(boardEl(ev.card.uid) || atRect(preRects.get(ev.card.uid)), `-${ev.amount}`, 'damage');
    } else if (ev.type === 'ward') {
      sfx.ward();
      floatText(boardEl(ev.card.uid) || atRect(preRects.get(ev.card.uid)), 'WARD!', 'info');
    } else if (ev.type === 'hitHero') {
      sfx.heroHit();
      floatText(heroEl(ev.target), `-${ev.amount}`, 'damage');
      shake(heroEl(ev.target));
      burst(heroEl(ev.target), '#ff5a5a', 12);
    } else if (ev.type === 'clash') {
      sfx.hit();
      if (ev.bonus) floatText(boardEl(ev.defender.uid) || atRect(preRects.get(ev.defender.uid)), '▲ counter +1', 'info');
    } else if (ev.type === 'death') {
      sfx.death();
      burst(atRect(preRects.get(ev.card.uid)), '#9d92c4', 14);
    } else if (ev.type === 'fatigue') {
      floatText(heroEl(ev.who), `fatigue -${ev.amount}`, 'damage');
      shake(heroEl(ev.who));
    } else if (ev.type === 'draw' && ev.who === 'player') {
      sfx.draw();
    } else if (ev.type === 'end') {
      if (ev.winner === 'player') { sfx.win(); lanternConfetti(46); saveBest(); }
      else sfx.lose();
    }
  }
}

function clearSelection() {
  ui.selectedHand = null;
  ui.selectedAttacker = null;
  ui.targetCursor = null;
}

function startGame() {
  g = createGame();
  g.phase = 'play';
  clearSelection();
  ui.helpOpen = false;
  ui.busy = false;
  intentOverride = null;
  const events = [];
  beginTurn(g, 'player', events);
  pushLog(g, 'The duel begins. Chain suits, counter the triangle.');
  draw();
  showBanner('Your turn', 'turn');
  sfx.turn();
}

async function doPlayCard(uid) {
  const card = g.player.hand.find((c) => c.uid === uid);
  if (!card || ui.busy) return;
  if (!canPlay(g, 'player', card)) {
    sfx.error();
    shake(handEl(uid));
    intentOverride = card.cost > g.player.mana
      ? `${card.name} costs ${card.cost} — you have ${g.player.mana} mana.`
      : 'Your board is full (5 minions).';
    draw();
    setTimeout(() => { intentOverride = null; draw(); }, 1600);
    return;
  }
  ui.busy = true;
  const events = playCard(g, 'player', uid);
  ui.justPlayed = uid;
  clearSelection();
  draw();
  presentEvents(events);
  await sleep(340);
  ui.justPlayed = null;
  ui.busy = false;
  draw();
}

async function doAttack(attackerUid, target) {
  if (ui.busy) return;
  ui.busy = true;
  const attackerEl = boardEl(attackerUid);
  const targetEl = target.kind === 'hero' ? heroEl('keeper') : boardEl(target.uid);
  const preRects = new Map();
  for (const m of [...g.player.board, ...g.keeper.board]) preRects.set(m.uid, rectOf(boardEl(m.uid)));
  lunge(attackerEl, targetEl);
  await sleep(210);
  const events = attack(g, 'player', attackerUid, target);
  clearSelection();
  draw();
  presentEvents(events, preRects);
  await sleep(380);
  ui.busy = false;
  draw();
}

async function keeperTurn() {
  ui.busy = true;
  clearSelection();
  showBanner("The Keeper's turn", 'keeper');
  await sleep(720);
  const startEvents = [];
  beginTurn(g, 'keeper', startEvents);
  intentOverride = 'The Keeper draws and considers its lanterns…';
  draw();
  presentEvents(startEvents);
  await sleep(620);

  // Play cards one at a time so each is readable.
  for (let guard = 0; guard < 8 && g.phase === 'play'; guard++) {
    const card = choosePlay(g);
    if (!card) break;
    intentOverride = `The Keeper plays ${card.name} (${SUITS[card.suit].glyph} ${SUITS[card.suit].name}).`;
    const events = playCard(g, 'keeper', card.uid);
    ui.justPlayed = card.uid;
    draw();
    presentEvents(events);
    await sleep(780);
    ui.justPlayed = null;
    draw();
  }

  // Then attack with each ready minion, telegraphing every swing.
  for (const minion of [...g.keeper.board]) {
    if (g.phase !== 'play') break;
    if (!minion.ready || minion.attacked) continue;
    const target = chooseAttack(g, minion);
    if (!target) continue;
    const targetName = target.kind === 'hero'
      ? 'you'
      : (g.player.board.find((m) => m.uid === target.uid) || {}).name;
    intentOverride = `${minion.name} attacks ${targetName}!`;
    draw();
    const preRects = new Map();
    for (const m of [...g.player.board, ...g.keeper.board]) preRects.set(m.uid, rectOf(boardEl(m.uid)));
    lunge(boardEl(minion.uid), target.kind === 'hero' ? heroEl('player') : boardEl(target.uid));
    await sleep(300);
    const events = attack(g, 'keeper', minion.uid, target);
    draw();
    presentEvents(events, preRects);
    await sleep(640);
  }

  intentOverride = null;
  if (g.phase === 'play') {
    const events = [];
    beginTurn(g, 'player', events);
    draw();
    presentEvents(events);
    showBanner('Your turn', 'turn');
    sfx.turn();
  }
  ui.busy = false;
  draw();
}

function endPlayerTurn() {
  if (g.phase !== 'play' || g.turn !== 'player' || ui.busy) return;
  g.mulliganAvailable = false;
  sfx.click();
  keeperTurn();
}

const actions = {
  button(action) {
    if (action === 'mute') { ui.muted = toggleMute(); draw(); return; }
    if (action === 'help') { ui.helpOpen = !ui.helpOpen; sfx.click(); draw(); return; }
    if (action === 'close-help') { ui.helpOpen = false; draw(); return; }
    if (ui.helpOpen) return;
    if (action === 'start' || action === 'again') { sfx.click(); startGame(); }
    else if (action === 'title') { g = createGame(); clearSelection(); intentOverride = null; draw(); }
    else if (action === 'end-turn') endPlayerTurn();
    else if (action === 'mulligan') {
      if (mulligan(g)) { sfx.draw(); clearSelection(); draw(); }
    }
  },
  handCard(uid) {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy || ui.helpOpen) return;
    if (ui.selectedHand === uid) { doPlayCard(uid); return; }
    ui.selectedHand = uid;
    ui.selectedAttacker = null;
    ui.targetCursor = null;
    sfx.select();
    draw();
  },
  boardCard(uid, sideName) {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy || ui.helpOpen) return;
    if (sideName === 'player') {
      const minion = g.player.board.find((m) => m.uid === uid);
      if (minion && minion.ready && !minion.attacked) {
        ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
        ui.selectedHand = null;
        ui.targetCursor = ui.selectedAttacker ? 0 : null;
        sfx.select();
        draw();
      } else if (minion) {
        sfx.error();
        intentOverride = minion.attacked
          ? `${minion.name} has already attacked this turn.`
          : `${minion.name} is still waking up — it attacks next turn (Swift aside).`;
        draw();
        setTimeout(() => { intentOverride = null; draw(); }, 1600);
      }
      return;
    }
    // Enemy minion: attack it if legal.
    if (ui.selectedAttacker) {
      const legal = validTargets(g, 'player').some((t) => t.kind === 'minion' && t.uid === uid);
      if (legal) doAttack(ui.selectedAttacker, { kind: 'minion', uid });
      else {
        sfx.error();
        intentOverride = 'A Guard stands in the way — attack the Guard first.';
        draw();
        setTimeout(() => { intentOverride = null; draw(); }, 1600);
      }
    }
  },
  hero(who) {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy || ui.helpOpen) return;
    if (who === 'keeper' && ui.selectedAttacker) {
      const legal = validTargets(g, 'player').some((t) => t.kind === 'hero');
      if (legal) doAttack(ui.selectedAttacker, { kind: 'hero' });
      else {
        sfx.error();
        intentOverride = 'A Guard protects the Keeper — clear it first.';
        draw();
        setTimeout(() => { intentOverride = null; draw(); }, 1600);
      }
    }
  },
  background() {
    if (ui.selectedHand || ui.selectedAttacker) { clearSelection(); draw(); }
  },
  selectHandIndex(i) {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy || ui.helpOpen) return;
    const card = g.player.hand[i];
    if (!card) return;
    ui.selectedHand = card.uid;
    ui.selectedAttacker = null;
    ui.targetCursor = null;
    sfx.select();
    draw();
  },
  confirm() {
    if (ui.helpOpen) { ui.helpOpen = false; draw(); return; }
    if (g.phase === 'title' || g.phase === 'over') { startGame(); return; }
    if (g.turn !== 'player' || ui.busy) return;
    if (ui.selectedAttacker) {
      const targets = validTargets(g, 'player');
      const target = targets[(ui.targetCursor || 0) % targets.length];
      if (target) doAttack(ui.selectedAttacker, target);
    } else if (ui.selectedHand) {
      doPlayCard(ui.selectedHand);
    }
  },
  cancel() {
    if (ui.helpOpen) { ui.helpOpen = false; draw(); return; }
    clearSelection();
    draw();
  },
  cycleTarget(dir) {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy) return;
    if (!ui.selectedAttacker) { actions.cycleAttacker(); return; }
    const targets = validTargets(g, 'player');
    ui.targetCursor = (((ui.targetCursor || 0) + dir) % targets.length + targets.length) % targets.length;
    sfx.select();
    draw();
  },
  cycleAttacker() {
    if (g.phase !== 'play' || g.turn !== 'player' || ui.busy) return;
    const ready = g.player.board.filter((m) => m.ready && !m.attacked);
    if (!ready.length) return;
    const idx = ready.findIndex((m) => m.uid === ui.selectedAttacker);
    const next = ready[(idx + 1) % ready.length];
    ui.selectedAttacker = next.uid;
    ui.selectedHand = null;
    ui.targetCursor = 0;
    sfx.select();
    draw();
  },
  restart() {
    if (g.phase === 'over' || g.phase === 'title') startGame();
  },
};

bindInput(root, actions);

// Screenshot states and normal boot.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot && SHOTS[shot]) {
  g = SHOTS[shot]();
  if (shot === 'duel') {
    // Show the decision in progress: a lifted hand card and a ready
    // attacker with its legal target lit.
    const fox = g.player.board.find((m) => m.id === 'ember-fox');
    if (fox) { ui.selectedAttacker = fox.uid; ui.targetCursor = 0; }
    const pyro = g.player.hand.find((c) => c.id === 'lantern-pyro');
    if (pyro) ui.selectedHand = null; // attacker selection tells the story
  }
  if (shot === 'victory') setTimeout(() => lanternConfetti(30), 250);
  draw();
} else {
  draw();
}
