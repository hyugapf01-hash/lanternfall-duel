// Lanternfall Duel — shared constants: hero totals, mana curve, board limits,
// and the four suits. Every suit is told apart by colour AND shape, so the
// table stays readable at thumbnail size and for colour-blind players.

export const HERO_HP = 30;
export const MAX_MANA = 8;
export const BOARD_MAX = 5;
export const HAND_MAX = 7;
export const OPENING_HAND = 4;

// Counter triangle: Ember burns Thorn, Thorn drinks Tide, Tide douses Ember.
// Star is wild: it counters nothing, is countered by nothing, and chains
// with every suit.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff6a3d', deep: '#7a2410', soft: '#ffd9c9', beats: 'thorn' },
  tide:  { name: 'Tide',  glyph: '●', color: '#3da9fc', deep: '#0d3d66', soft: '#cfe9ff', beats: 'ember' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#4ecb71', deep: '#14532d', soft: '#d2f4dc', beats: 'tide' },
  star:  { name: 'Star',  glyph: '★', color: '#ffc53d', deep: '#6b4a00', soft: '#ffefc2', beats: null },
};

export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'star'];

// True when suit A counters suit B (+1 damage in a minion clash).
export function counters(a, b) {
  return SUITS[a] && SUITS[a].beats === b;
}

// Two suits chain together when they match, or when either one is Star.
export function chainsWith(a, b) {
  return a === b || a === 'star' || b === 'star';
}

export const ABILITY_LABEL = {
  guard: 'Guard',
  swift: 'Swift',
  ward: 'Ward',
  surge: 'Surge',
  spark: 'Spark',
  drain: 'Drain',
};

export const ABILITY_TEXT = {
  guard: 'Guard — enemies must attack this first.',
  swift: 'Swift — can attack the turn it is played.',
  ward: 'Ward — shrugs off the first damage it takes.',
  surge: 'Surge — draw a card when played.',
  spark: 'Spark — burn the enemy hero when played.',
  drain: 'Drain — mend your hero when played.',
};
