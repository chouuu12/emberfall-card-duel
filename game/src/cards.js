// cards.js — the three suits and every card definition in Emberfall.
// A card is data only: what it costs, what it does, and which suit it
// belongs to. Rules live in rules.js, the rival's brain in ai.js.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', glyph: '▲', colour: '#ff7a3c', deep: '#8a2b12', blurb: 'Burns hard and fast.' },
  tide:  { id: 'tide',  name: 'Tide',  glyph: '●', colour: '#3ec6e0', deep: '#0d4a63', blurb: 'Flows, draws and mends.' },
  thorn: { id: 'thorn', name: 'Thorn', glyph: '◆', colour: '#7ed957', deep: '#245c1e', blurb: 'Guards, then bites back.' },
};

// kind: strike = damage, guard = block, mend = heal, surge = draw + energy,
// drain = damage and heal, pierce = damage that ignores block.
export const CARD_LIBRARY = [
  { id: 'spark-jab',     name: 'Spark Jab',     suit: 'ember', cost: 0, kind: 'strike', power: 3,  text: 'Deal 3 damage.' },
  { id: 'cinder-arc',    name: 'Cinder Arc',    suit: 'ember', cost: 1, kind: 'strike', power: 6,  text: 'Deal 6 damage.' },
  { id: 'pyre-lance',    name: 'Pyre Lance',    suit: 'ember', cost: 2, kind: 'pierce', power: 7,  text: 'Deal 7 damage. Ignores Guard.' },
  { id: 'falling-star',  name: 'Falling Star',  suit: 'ember', cost: 3, kind: 'strike', power: 13, text: 'Deal 13 damage.' },
  { id: 'ash-veil',      name: 'Ash Veil',      suit: 'ember', cost: 1, kind: 'guard',  power: 6,  text: 'Gain 6 Guard.' },
  { id: 'ember-heart',   name: 'Ember Heart',   suit: 'ember', cost: 1, kind: 'surge',  power: 1,  text: 'Draw 1 card. Gain 1 Energy.' },

  { id: 'ripple-cut',    name: 'Ripple Cut',    suit: 'tide',  cost: 0, kind: 'strike', power: 2,  text: 'Deal 2 damage. Draw 1 card.', draw: 1 },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  cost: 1, kind: 'drain',  power: 4,  text: 'Deal 4 damage. Heal 3.', heal: 3 },
  { id: 'moonlit-tide',  name: 'Moonlit Tide',  suit: 'tide',  cost: 1, kind: 'mend',   power: 6,  text: 'Heal 6 life.' },
  { id: 'deep-current',  name: 'Deep Current',  suit: 'tide',  cost: 2, kind: 'surge',  power: 2,  text: 'Draw 2 cards. Gain 1 Energy.' },
  { id: 'glass-wave',    name: 'Glass Wave',    suit: 'tide',  cost: 2, kind: 'strike', power: 8,  text: 'Deal 8 damage.' },
  { id: 'still-water',   name: 'Still Water',   suit: 'tide',  cost: 1, kind: 'guard',  power: 7,  text: 'Gain 7 Guard.' },

  { id: 'briar-snap',    name: 'Briar Snap',    suit: 'thorn', cost: 0, kind: 'guard',  power: 4,  text: 'Gain 4 Guard.' },
  { id: 'thorn-wall',    name: 'Thorn Wall',    suit: 'thorn', cost: 1, kind: 'guard',  power: 9,  text: 'Gain 9 Guard.' },
  { id: 'root-lash',     name: 'Root Lash',     suit: 'thorn', cost: 1, kind: 'strike', power: 5,  text: 'Deal 5 damage.' },
  { id: 'venom-bloom',   name: 'Venom Bloom',   suit: 'thorn', cost: 2, kind: 'drain',  power: 6,  text: 'Deal 6 damage. Heal 4.', heal: 4 },
  { id: 'old-oak',       name: 'Old Oak',       suit: 'thorn', cost: 2, kind: 'mend',   power: 9,  text: 'Heal 9 life.' },
  { id: 'wild-seed',     name: 'Wild Seed',     suit: 'thorn', cost: 0, kind: 'surge',  power: 1,  text: 'Draw 1 card.' },
];

export const REWARD_POOL = [
  'falling-star', 'pyre-lance', 'deep-current', 'glass-wave',
  'thorn-wall', 'venom-bloom', 'moonlit-tide', 'ember-heart',
];

let instanceCounter = 0;

export function cardById(id) {
  return CARD_LIBRARY.find((card) => card.id === id);
}

export function makeCardInstance(id) {
  const base = cardById(id);
  instanceCounter += 1;
  return { ...base, uid: `${id}-${instanceCounter}` };
}

export function buildPlayerDeck() {
  const recipe = [
    'spark-jab', 'spark-jab', 'cinder-arc', 'cinder-arc', 'pyre-lance',
    'ash-veil', 'ember-heart',
    'ripple-cut', 'ripple-cut', 'undertow', 'moonlit-tide',
    'deep-current', 'still-water',
    'briar-snap', 'briar-snap', 'thorn-wall', 'root-lash',
    'root-lash', 'wild-seed',
  ];
  return recipe.map(makeCardInstance);
}

export function suitGlyph(suitId) {
  return SUITS[suitId].glyph;
}

export function kindLabel(kind) {
  return {
    strike: 'STRIKE', pierce: 'PIERCE', guard: 'GUARD',
    mend: 'MEND', surge: 'SURGE', drain: 'DRAIN',
  }[kind] || kind.toUpperCase();
}
