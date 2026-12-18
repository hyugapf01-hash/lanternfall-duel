// Game state and rules: decks, turns, playing cards, chains, counters,
// combat, fatigue, and win checks. Pure logic — no DOM, no sound. Each
// action returns a list of event descriptors the caller turns into
// animation, floating numbers, log lines, and audio.

import { HERO_HP, MAX_MANA, BOARD_MAX, HAND_MAX, OPENING_HAND, counters, chainsWith } from './config.js';
import { buildDeck } from './cards.js';

function makeSide(name, rng) {
  return {
    name,
    hp: HERO_HP,
    maxHp: HERO_HP,
    mana: 0,
    maxMana: 0,
    fatigue: 0,
    deck: buildDeck(rng),
    hand: [],
    board: [],
  };
}

export function createGame(rng = Math.random) {
  const g = {
    phase: 'title', // title | play | over
    turn: 'player', // player | keeper
    turnNum: 0,
    player: makeSide('You', rng),
    keeper: makeSide('The Keeper', rng),
    chainSuit: null, // suit of the last card played this turn
    chainCount: 0,
    winner: null,
    log: [],
    stats: { turns: 0, damageDealt: 0, biggestChain: 0, cardsPlayed: 0 },
    mulliganAvailable: true,
    intent: 'The Keeper is watching your lanterns.',
  };
  for (let i = 0; i < OPENING_HAND; i++) {
    g.player.hand.push(g.player.deck.pop());
    g.keeper.hand.push(g.keeper.deck.pop());
  }
  return g;
}

export function side(g, who) { return who === 'player' ? g.player : g.keeper; }
export function foe(g, who) { return who === 'player' ? g.keeper : g.player; }
export function foeName(who) { return who === 'player' ? 'keeper' : 'player'; }

export function pushLog(g, line) {
  g.log.push(line);
  if (g.log.length > 40) g.log.shift();
}

// Draw one card; an empty deck means escalating fatigue damage instead.
export function drawCard(g, who, events) {
  const s = side(g, who);
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.hp -= s.fatigue;
    events.push({ type: 'fatigue', who, amount: s.fatigue });
    pushLog(g, `${s.name} has no cards left — fatigue ${s.fatigue}.`);
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length >= HAND_MAX) {
    events.push({ type: 'burn', who, card });
    pushLog(g, `${s.name}'s hand is full — ${card.name} burns away.`);
    return null;
  }
  s.hand.push(card);
  events.push({ type: 'draw', who, card });
  return card;
}

// Begin a side's turn: mana grows (capped), refills, minions wake, draw.
export function beginTurn(g, who, events) {
  const s = side(g, who);
  g.turn = who;
  g.chainSuit = null;
  g.chainCount = 0;
  if (who === 'player') {
    g.turnNum += 1;
    g.stats.turns = g.turnNum;
  }
  s.maxMana = Math.min(MAX_MANA, s.maxMana + 1);
  s.mana = s.maxMana;
  for (const m of s.board) { m.ready = true; m.attacked = false; }
  const firstTurnOfGame = who === 'player' && g.turnNum === 1;
  if (!firstTurnOfGame) drawCard(g, who, events);
  events.push({ type: 'turn', who });
}

export function canPlay(g, who, card) {
  const s = side(g, who);
  return g.phase === 'play' && g.turn === who && card.cost <= s.mana && s.board.length < BOARD_MAX;
}

// Play a hand card onto the board. Chain rule: if its suit chains with the
// previous card played this turn, it arrives +1/+1 and the chain grows.
export function playCard(g, who, uid) {
  const events = [];
  const s = side(g, who);
  const idx = s.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return events;
  const card = s.hand[idx];
  if (!canPlay(g, who, card)) return events;
  s.hand.splice(idx, 1);
  s.mana -= card.cost;

  let chained = false;
  if (g.chainSuit && chainsWith(card.suit, g.chainSuit)) {
    chained = true;
    g.chainCount += 1;
    card.atk += 1;
    card.hp += 1;
    card.maxHp += 1;
    card.chained = true;
    if (who === 'player') g.stats.biggestChain = Math.max(g.stats.biggestChain, g.chainCount);
  } else {
    g.chainCount = 1;
  }
  g.chainSuit = card.suit;
  card.ready = card.ability === 'swift';
  card.attacked = false;
  s.board.push(card);
  if (who === 'player') g.stats.cardsPlayed += 1;
  events.push({ type: 'play', who, card, chained, chainCount: g.chainCount });
  pushLog(g, `${s.name} played ${card.name}${chained ? ` — chain ×${g.chainCount}!` : ''}.`);

  if (card.ability === 'spark') {
    const f = foe(g, who);
    f.hp -= card.amount;
    if (who === 'player') g.stats.damageDealt += card.amount;
    events.push({ type: 'spark', who, target: foeName(who), amount: card.amount, card });
    pushLog(g, `${card.name} sparks ${foe(g, who).name} for ${card.amount}.`);
  } else if (card.ability === 'drain') {
    const healed = Math.min(card.amount, s.maxHp - s.hp);
    s.hp += healed;
    events.push({ type: 'heal', who, amount: healed, card });
    pushLog(g, `${card.name} mends ${s.name} for ${healed}.`);
  } else if (card.ability === 'surge') {
    drawCard(g, who, events);
  }
  checkEnd(g, events);
  return events;
}

// Legal attack targets for a ready minion: Guards first, otherwise any
// enemy minion or the enemy hero. Targets are {kind:'hero'} or
// {kind:'minion', uid}.
export function validTargets(g, who) {
  const f = foe(g, who);
  const guards = f.board.filter((m) => m.ability === 'guard');
  if (guards.length) return guards.map((m) => ({ kind: 'minion', uid: m.uid }));
  return [...f.board.map((m) => ({ kind: 'minion', uid: m.uid })), { kind: 'hero' }];
}

export function counterBonus(attacker, defender) {
  return defender && counters(attacker.suit, defender.suit) ? 1 : 0;
}

function damageMinion(g, ownerWho, minion, amount, events, source) {
  if (amount <= 0) return;
  if (minion.wardUp) {
    minion.wardUp = false;
    events.push({ type: 'ward', who: ownerWho, card: minion });
    pushLog(g, `${minion.name}'s ward shatters — no damage.`);
    return;
  }
  minion.hp -= amount;
  events.push({ type: 'damage', who: ownerWho, card: minion, amount, source });
}

// Resolve one attack. Minion clashes deal damage both ways, and the
// counter triangle adds +1 to whichever side counters the other.
export function attack(g, who, attackerUid, target) {
  const events = [];
  const s = side(g, who);
  const f = foe(g, who);
  const attacker = s.board.find((m) => m.uid === attackerUid);
  if (!attacker || !attacker.ready || attacker.attacked) return events;
  const legal = validTargets(g, who).some(
    (t) => t.kind === target.kind && (t.kind === 'hero' || t.uid === target.uid),
  );
  if (!legal) return events;
  attacker.attacked = true;
  attacker.ready = false;

  if (target.kind === 'hero') {
    f.hp -= attacker.atk;
    if (who === 'player') g.stats.damageDealt += attacker.atk;
    events.push({ type: 'hitHero', who, target: foeName(who), card: attacker, amount: attacker.atk });
    pushLog(g, `${attacker.name} strikes ${f.name} for ${attacker.atk}.`);
  } else {
    const defender = f.board.find((m) => m.uid === target.uid);
    if (!defender) return events;
    const bonus = counterBonus(attacker, defender);
    const backBonus = counterBonus(defender, attacker);
    events.push({ type: 'clash', who, card: attacker, defender, bonus, backBonus });
    damageMinion(g, foeName(who), defender, attacker.atk + bonus, events, attacker);
    damageMinion(g, who, attacker, defender.atk + backBonus, events, defender);
    pushLog(g, `${attacker.name} clashes with ${defender.name}${bonus ? ' — counter +1!' : ''}.`);
  }
  sweepDead(g, events);
  checkEnd(g, events);
  return events;
}

function sweepDead(g, events) {
  for (const who of ['player', 'keeper']) {
    const s = side(g, who);
    const dead = s.board.filter((m) => m.hp <= 0);
    for (const m of dead) {
      events.push({ type: 'death', who, card: m });
      pushLog(g, `${m.name} gutters out.`);
    }
    s.board = s.board.filter((m) => m.hp > 0);
  }
}

export function checkEnd(g, events) {
  if (g.phase !== 'play') return;
  if (g.keeper.hp <= 0 && g.player.hp > 0) g.winner = 'player';
  else if (g.player.hp <= 0 && g.keeper.hp > 0) g.winner = 'keeper';
  else if (g.player.hp <= 0 && g.keeper.hp <= 0) g.winner = g.player.hp >= g.keeper.hp ? 'player' : 'keeper';
  if (g.winner) {
    g.phase = 'over';
    events.push({ type: 'end', winner: g.winner });
    pushLog(g, g.winner === 'player' ? 'The Keeper\'s last lantern falls. You win!' : 'Your lanterns go dark. The Keeper wins.');
  }
}

// One free redraw of the opening hand, before anything is played.
export function mulligan(g) {
  if (!g.mulliganAvailable || g.phase !== 'play' || g.turn !== 'player' || g.turnNum !== 1) return false;
  const s = g.player;
  s.deck.push(...s.hand);
  s.hand = [];
  for (let i = s.deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]];
  }
  for (let i = 0; i < OPENING_HAND; i++) s.hand.push(s.deck.pop());
  g.mulliganAvailable = false;
  pushLog(g, 'You shuffle your opening hand and redraw.');
  return true;
}

export function boardPower(s) {
  return s.board.reduce((sum, m) => sum + m.atk, 0);
}
