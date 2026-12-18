// Frozen screenshot states (?shot=duel|title|victory|defeat). Each builds a
// real game state through the same state module the live game uses, so the
// screenshots are honest renders of the actual table.

import { createGame, pushLog } from './state.js';
import { makeInstance } from './cards.js';

function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function place(side, id, { hp = null, ready = false, attacked = false, chained = false } = {}) {
  const card = makeInstance(id);
  if (hp != null) card.hp = hp;
  card.ready = ready;
  card.attacked = attacked;
  card.chained = chained;
  if (chained) { card.atk += 1; card.hp += 1; card.maxHp += 1; }
  side.board.push(card);
  return card;
}

function handOf(side, ids) {
  side.hand = ids.map(makeInstance);
}

// The cover: a mid-duel table — both boards populated, both hands visible,
// a chain just lit, life totals 24 vs 18, mana partly spent.
export function shotDuel() {
  const g = createGame(seededRng(7));
  g.phase = 'play';
  g.turn = 'player';
  g.turnNum = 6;
  g.stats = { turns: 6, damageDealt: 12, biggestChain: 2, cardsPlayed: 7 };
  g.mulliganAvailable = false;

  g.player.hp = 24;
  g.player.maxMana = 6;
  g.player.mana = 3;
  place(g.player, 'ember-fox', { ready: true });
  place(g.player, 'moss-golem', { hp: 4, ready: true });
  place(g.player, 'comet-rider', { ready: true, chained: true });
  handOf(g.player, ['lantern-pyro', 'tide-keeper', 'wish-moth', 'petal-medic', 'ashwing']);

  g.keeper.hp = 18;
  g.keeper.maxMana = 6;
  g.keeper.mana = 0;
  place(g.keeper, 'harbor-warden', { hp: 5 });
  place(g.keeper, 'thorn-hound', {});
  place(g.keeper, 'moon-jelly', { hp: 3 });
  handOf(g.keeper, ['cinder-imp', 'oracle-lamp', 'elder-oak', 'deep-current']);

  g.chainSuit = 'star';
  g.chainCount = 2;
  pushLog(g, 'The Keeper played Moon Jelly — Surge.');
  pushLog(g, 'You played Wish Moth.');
  pushLog(g, 'You played Comet Rider — chain ×2!');
  pushLog(g, 'Ember Fox is ready. The Harbor Warden guards the Keeper.');
  g.intent = 'The Keeper holds 4 cards · next mana 7 · board power 7.';
  return g;
}

export function shotTitle() {
  const g = createGame(seededRng(11));
  g.phase = 'title';
  return g;
}

function endState(winner) {
  const g = shotDuel();
  g.phase = 'over';
  g.winner = winner;
  g.chainCount = 0;
  g.chainSuit = null;
  if (winner === 'player') {
    g.keeper.hp = 0;
    g.player.hp = 14;
    g.stats = { turns: 11, damageDealt: 34, biggestChain: 3, cardsPlayed: 16 };
    pushLog(g, 'Solstice Drake strikes The Keeper for 8.');
    pushLog(g, 'The Keeper\'s last lantern falls. You win!');
  } else {
    g.player.hp = 0;
    g.keeper.hp = 9;
    g.stats = { turns: 12, damageDealt: 21, biggestChain: 2, cardsPlayed: 15 };
    pushLog(g, 'The Last Lantern strikes You for 7.');
    pushLog(g, 'Your lanterns go dark. The Keeper wins.');
  }
  return g;
}

export function shotVictory() { return endState('player'); }
export function shotDefeat() { return endState('keeper'); }

export const SHOTS = {
  duel: shotDuel,
  title: shotTitle,
  victory: shotVictory,
  defeat: shotDefeat,
};
