// state.js — one duel's whole state and how a round is set up:
// shuffled decks, opening hands, life totals and the turn counters.

import { buildPlayerDeck, makeCardInstance } from './cards.js';
import { HAND_LIMIT } from './rules.js';

export const WARDENS = [
  { name: 'Sella, the Ash Warden', title: 'First Warden of the Fall', hp: 26, damage: 0, glyph: '▲', colour: '#ff7a3c' },
  { name: 'Miren, the Drowned Warden', title: 'Second Warden of the Fall', hp: 34, damage: 1, glyph: '●', colour: '#3ec6e0' },
  { name: 'Thessa, the Briar Warden', title: 'Last Warden of the Fall', hp: 44, damage: 2, glyph: '◆', colour: '#7ed957' },
];

export const DIFFICULTIES = {
  story:    { id: 'story',    label: 'Story',    hpScale: 0.8, damage: -1 },
  standard: { id: 'standard', label: 'Standard', hpScale: 1.0, damage: 0 },
  brutal:   { id: 'brutal',   label: 'Brutal',   hpScale: 1.25, damage: 2 },
};

// Small seeded shuffle so screenshot scenes and replays are stable.
export function seededRandom(seed) {
  let value = seed >>> 0 || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function shuffleDeck(deck, random) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function createDuelState(difficultyId, seed) {
  return {
    screen: 'title',
    difficulty: DIFFICULTIES[difficultyId] || DIFFICULTIES.standard,
    seed: seed || 20261218,
    round: 1,
    score: 0,
    turn: 1,
    player: { name: 'You, the Emberfall Duelist', hp: 32, maxHp: 32, block: 0 },
    rival: { name: '', title: '', hp: 1, maxHp: 1, block: 0, glyph: '▲', colour: '#ff7a3c' },
    energy: 3,
    maxEnergy: 3,
    deck: [],
    hand: [],
    discard: [],
    playedPile: [],
    rivalHand: [],
    intent: null,
    playedThisTurn: [],
    lastSuitPlayed: null,
    chainLength: 0,
    triadUsedThisTurn: false,
    kindleMode: false,
    busy: false,
    log: [],
    fx: [],
    stats: { cardsPlayed: 0, biggestHit: 0, triads: 0, turnsTaken: 0 },
    rewardChoices: [],
    deckRecipeBonus: [],
  };
}

export function startRound(state, round) {
  const warden = WARDENS[round - 1];
  const random = seededRandom(state.seed + round * 7919);
  state.round = round;
  state.turn = 1;
  state.rival = {
    name: warden.name,
    title: warden.title,
    glyph: warden.glyph,
    colour: warden.colour,
    maxHp: Math.round(warden.hp * state.difficulty.hpScale),
    hp: Math.round(warden.hp * state.difficulty.hpScale),
    block: 0,
    damageBonus: warden.damage + state.difficulty.damage,
  };
  state.player.block = 0;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + (round > 1 ? 8 : 0));
  if (round === 1) state.player.hp = state.player.maxHp;
  state.deck = shuffleDeck(
    [...buildPlayerDeck(), ...state.deckRecipeBonus.map(makeCardInstance)],
    random,
  );
  state.hand = [];
  state.discard = [];
  state.playedPile = [];
  state.rivalHand = [];
  state.log = [`${warden.name} steps onto the table.`];
  resetTurnCounters(state);
  state.energy = state.maxEnergy;
  drawCards(state, 5);
  return state;
}

export function resetTurnCounters(state) {
  state.playedThisTurn = [];
  state.lastSuitPlayed = null;
  state.chainLength = 0;
  state.triadUsedThisTurn = false;
  state.kindleMode = false;
}

export function drawCards(state, count) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (state.hand.length >= HAND_LIMIT) break;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffleDeck(state.discard, seededRandom(state.seed + state.turn * 31 + i));
      state.discard = [];
      state.log.unshift('Your discard pile is shuffled back into the deck.');
    }
    const card = state.deck.pop();
    state.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

export function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 5);
}
