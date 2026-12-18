// The Keeper's brain. Deliberately readable rather than perfect: it plays
// its best-value cards (preferring suit chains), takes favourable trades,
// removes big threats, and goes for the hero when ahead or when it smells
// lethal. The intent line tells the player what it is about to do.

import { chainsWith } from './config.js';
import { validTargets, counterBonus, boardPower } from './state.js';

function cardValue(g, card) {
  let v = card.atk * 1.1 + card.hp;
  if (card.ability === 'guard') v += 1.2;
  if (card.ability === 'swift') v += 1.0;
  if (card.ability === 'ward') v += 1.0;
  if (card.ability === 'spark') v += card.amount * 1.1;
  if (card.ability === 'drain') v += Math.min(card.amount, 30 - g.keeper.hp) * 0.7;
  if (card.ability === 'surge') v += 1.6;
  // Chaining is worth real stats, so the Keeper hunts for suit matches.
  if (g.chainSuit && chainsWith(card.suit, g.chainSuit)) v += 2.2;
  // A counter to something on the player's board is a small bonus.
  if (g.player.board.some((m) => counterBonus(card, m))) v += 0.6;
  return v;
}

// Next card the Keeper wants to play this turn, or null when it is done.
export function choosePlay(g) {
  const k = g.keeper;
  if (k.board.length >= 5) return null;
  const affordable = k.hand.filter((c) => c.cost <= k.mana);
  if (!affordable.length) return null;
  // Prefer spending mana efficiently: best value per cost, but do not
  // dribble out a 1-drop when a fatty is playable right now.
  affordable.sort((a, b) => cardValue(g, b) - cardValue(g, a));
  const best = affordable[0];
  const cheap = affordable.filter((c) => c.cost <= 2);
  if (best.cost >= 5 && cheap.length && k.mana >= best.cost + 1) return cheap[0];
  return best;
}

// Score one possible attack; higher is better for the Keeper.
function attackScore(g, attacker, target) {
  const p = g.player;
  if (target.kind === 'hero') {
    let s = attacker.atk * 1.15;
    if (attacker.atk >= p.hp) s += 100; // lethal
    if (boardPower(g.keeper) > boardPower(p)) s += 1.5; // ahead: press
    if (p.hp <= 10) s += 2;
    // Do not throw a huge minion into a wall of guards next turn for free.
    return s;
  }
  const defender = p.board.find((m) => m.uid === target.uid);
  if (!defender) return -Infinity;
  const dealt = attacker.atk + counterBonus(attacker, defender);
  const taken = defender.atk + counterBonus(defender, attacker);
  const kills = dealt >= defender.hp && !defender.wardUp;
  const dies = taken >= attacker.hp && !attacker.wardUp;
  let s = 0;
  if (kills) s += defender.atk * 1.3 + defender.hp * 0.5 + 2;
  else s += dealt * 0.55;
  if (defender.ability === 'guard') s += 1.4;
  if (dies) s -= attacker.atk * 1.1 + attacker.hp * 0.4;
  if (kills && !dies) s += 3; // clean trade — the Keeper loves these
  if (defender.wardUp) s -= 1.2; // popping a ward with a big swing is wasteful
  return s;
}

// Best attack for one ready Keeper minion, or null to hold it back.
export function chooseAttack(g, attacker) {
  const targets = validTargets(g, 'keeper');
  let best = null;
  let bestScore = -Infinity;
  for (const t of targets) {
    const s = attackScore(g, attacker, t);
    if (s > bestScore) { bestScore = s; best = t; }
  }
  // Hold back only when every option is a clearly losing trade and the
  // hero is not reachable.
  if (best && best.kind === 'minion' && bestScore < -2.5) return null;
  return best;
}

// A plain-language read on the Keeper, shown during the player's turn so
// its next move is never a total surprise.
export function keeperIntent(g) {
  const k = g.keeper;
  const threat = boardPower(k);
  const nextMana = Math.min(8, k.maxMana + 1);
  if (g.phase !== 'play') return '';
  if (g.turn === 'keeper') return 'The Keeper is moving…';
  if (threat >= g.player.hp && threat > 0) return `Careful — the Keeper's board threatens ${threat} damage. That is lethal.`;
  if (k.hand.length >= 5) return `The Keeper holds ${k.hand.length} cards and will have ${nextMana} mana. Expect a chain.`;
  if (threat >= 8) return `The Keeper's board hits for ${threat}. Trade or race — do not drift.`;
  if (k.hp <= 10) return 'The Keeper is guttering. Push damage before it mends.';
  return `The Keeper holds ${k.hand.length} card${k.hand.length === 1 ? '' : 's'} · next mana ${nextMana} · board power ${threat}.`;
}
