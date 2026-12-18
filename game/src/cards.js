// The card pool: 24 original lantern-spirits across the four suits.
// Each card is name, cost, attack/health, suit, one ability, and an art
// motif key the renderer turns into a little procedural SVG scene.

export const POOL = [
  // Ember ▲ — fast, hot, burns the hero directly.
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', cost: 1, atk: 2, hp: 1, ability: 'swift',  amount: 0, art: 'flame',  text: 'Swift' },
  { id: 'ember-fox',     name: 'Ember Fox',     suit: 'ember', cost: 2, atk: 3, hp: 2, ability: 'none',   amount: 0, art: 'fox',    text: 'Quick paws, quicker sparks.' },
  { id: 'lantern-pyro',  name: 'Lantern Pyro',  suit: 'ember', cost: 3, atk: 3, hp: 3, ability: 'spark',  amount: 2, art: 'lantern', text: 'Spark 2' },
  { id: 'ashwing',       name: 'Ashwing',       suit: 'ember', cost: 4, atk: 5, hp: 3, ability: 'swift',  amount: 0, art: 'wing',   text: 'Swift' },
  { id: 'forge-giant',   name: 'Forge Giant',   suit: 'ember', cost: 6, atk: 7, hp: 6, ability: 'spark',  amount: 3, art: 'tower',  text: 'Spark 3' },
  { id: 'solstice-drake',name: 'Solstice Drake',suit: 'ember', cost: 7, atk: 8, hp: 7, ability: 'none',   amount: 0, art: 'drake',  text: 'The longest night fears it.' },

  // Tide ● — wards, card draw, staying power.
  { id: 'puddle-sprite', name: 'Puddle Sprite', suit: 'tide',  cost: 1, atk: 1, hp: 3, ability: 'ward',   amount: 0, art: 'drop',   text: 'Ward' },
  { id: 'tide-keeper',   name: 'Tide Keeper',   suit: 'tide',  cost: 2, atk: 2, hp: 4, ability: 'guard',  amount: 0, art: 'wave',   text: 'Guard' },
  { id: 'moon-jelly',    name: 'Moon Jelly',    suit: 'tide',  cost: 3, atk: 2, hp: 5, ability: 'surge',  amount: 0, art: 'jelly',  text: 'Surge — draw a card' },
  { id: 'harbor-warden', name: 'Harbor Warden', suit: 'tide',  cost: 4, atk: 3, hp: 7, ability: 'guard',  amount: 0, art: 'anchor', text: 'Guard' },
  { id: 'deep-current',  name: 'Deep Current',  suit: 'tide',  cost: 5, atk: 5, hp: 6, ability: 'ward',   amount: 0, art: 'wave',   text: 'Ward' },
  { id: 'leviathan-lamp',name: 'Leviathan Lamp',suit: 'tide',  cost: 7, atk: 6, hp: 9, ability: 'surge',  amount: 0, art: 'whale',  text: 'Surge — draw a card' },

  // Thorn ◆ — guards and mending, wins by outlasting.
  { id: 'briar-sprout',  name: 'Briar Sprout',  suit: 'thorn', cost: 1, atk: 1, hp: 2, ability: 'drain',  amount: 2, art: 'sprout', text: 'Drain 2' },
  { id: 'thorn-hound',   name: 'Thorn Hound',   suit: 'thorn', cost: 2, atk: 3, hp: 3, ability: 'none',   amount: 0, art: 'hound',  text: 'It guards the garden gate.' },
  { id: 'moss-golem',    name: 'Moss Golem',    suit: 'thorn', cost: 3, atk: 2, hp: 6, ability: 'guard',  amount: 0, art: 'golem',  text: 'Guard' },
  { id: 'petal-medic',   name: 'Petal Medic',   suit: 'thorn', cost: 4, atk: 3, hp: 5, ability: 'drain',  amount: 4, art: 'petal',  text: 'Drain 4' },
  { id: 'elder-oak',     name: 'Elder Oak',     suit: 'thorn', cost: 5, atk: 4, hp: 8, ability: 'guard',  amount: 0, art: 'tree',   text: 'Guard' },
  { id: 'verdant-queen', name: 'Verdant Queen', suit: 'thorn', cost: 6, atk: 6, hp: 8, ability: 'drain',  amount: 3, art: 'crown',  text: 'Drain 3' },

  // Star ★ — wild suit: chains with everything, counters nothing.
  { id: 'wish-moth',     name: 'Wish Moth',     suit: 'star',  cost: 1, atk: 2, hp: 2, ability: 'none',   amount: 0, art: 'moth',   text: 'Wild suit — chains with all.' },
  { id: 'comet-rider',   name: 'Comet Rider',   suit: 'star',  cost: 3, atk: 4, hp: 3, ability: 'swift',  amount: 0, art: 'comet',  text: 'Swift' },
  { id: 'oracle-lamp',   name: 'Oracle Lamp',   suit: 'star',  cost: 3, atk: 2, hp: 4, ability: 'surge',  amount: 0, art: 'lantern', text: 'Surge — draw a card' },
  { id: 'night-cartographer', name: 'Night Cartographer', suit: 'star', cost: 4, atk: 4, hp: 5, ability: 'ward', amount: 0, art: 'map', text: 'Ward' },
  { id: 'aurora-stag',   name: 'Aurora Stag',   suit: 'star',  cost: 5, atk: 6, hp: 5, ability: 'swift',  amount: 0, art: 'stag',   text: 'Swift' },
  { id: 'the-last-lantern', name: 'The Last Lantern', suit: 'star', cost: 7, atk: 7, hp: 8, ability: 'guard', amount: 0, art: 'lantern', text: 'Guard' },
];

const BY_ID = Object.fromEntries(POOL.map((c) => [c.id, c]));

// A 28-card deck: cheap spirits doubled so early turns always have plays,
// the big finishers single so they feel like events.
const RECIPE = [
  'cinder-imp', 'cinder-imp', 'ember-fox', 'ember-fox', 'lantern-pyro', 'ashwing', 'forge-giant', 'solstice-drake',
  'puddle-sprite', 'puddle-sprite', 'tide-keeper', 'tide-keeper', 'moon-jelly', 'harbor-warden', 'deep-current', 'leviathan-lamp',
  'briar-sprout', 'briar-sprout', 'thorn-hound', 'thorn-hound', 'moss-golem', 'petal-medic', 'elder-oak', 'verdant-queen',
  'wish-moth', 'comet-rider', 'oracle-lamp', 'night-cartographer', 'aurora-stag', 'the-last-lantern',
];

let uidSeq = 1;

// A live instance of a pool card: mutable health, readiness, ward state.
export function makeInstance(id) {
  const base = BY_ID[id];
  return {
    uid: uidSeq++,
    id: base.id,
    name: base.name,
    suit: base.suit,
    cost: base.cost,
    atk: base.atk,
    hp: base.hp,
    maxHp: base.hp,
    ability: base.ability,
    amount: base.amount,
    art: base.art,
    text: base.text,
    ready: false,
    attacked: false,
    wardUp: base.ability === 'ward',
    chained: false,
  };
}

export function buildDeck(rng) {
  const deck = RECIPE.map(makeInstance);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
