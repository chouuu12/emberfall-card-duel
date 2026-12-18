// ai.js — the Warden's brain. The rival never hides: its hand lies
// face-up on the table and its next move is announced as an Intent
// before you play, so every turn is about reading and countering it.

import { makeCardInstance } from './cards.js';
import { seededRandom } from './state.js';

const RIVAL_CARD_POOL = [
  'cinder-arc', 'root-lash', 'undertow', 'ash-veil', 'still-water',
  'thorn-wall', 'glass-wave', 'venom-bloom', 'pyre-lance', 'moonlit-tide',
];

// The rival holds four face-up cards. The leftmost is the one it will
// play; after it acts, the row slides and a new card is dealt in.
export function dealRivalHand(state) {
  const random = seededRandom(state.seed + state.round * 104729 + state.turn * 17);
  while (state.rivalHand.length < 4) {
    const pick = RIVAL_CARD_POOL[Math.floor(random() * RIVAL_CARD_POOL.length)];
    state.rivalHand.push(makeCardInstance(pick));
  }
  return state.rivalHand;
}

// The Warden picks with simple, readable habits: it mends when hurt,
// guards when you are chaining, and otherwise strikes with its biggest
// affordable card. The chosen card moves to the front of its hand.
export function chooseRivalIntent(state) {
  dealRivalHand(state);
  const hurt = state.rival.hp <= state.rival.maxHp * 0.35;
  const youAreChaining = state.chainLength >= 2;
  let chosen = null;
  if (hurt) chosen = state.rivalHand.find((card) => card.kind === 'mend' || card.kind === 'drain');
  if (!chosen && youAreChaining) chosen = state.rivalHand.find((card) => card.kind === 'guard');
  if (!chosen) {
    const strikes = state.rivalHand
      .filter((card) => ['strike', 'pierce', 'drain'].includes(card.kind))
      .sort((a, b) => b.power - a.power);
    chosen = strikes[0] || state.rivalHand[0];
  }
  state.rivalHand = [chosen, ...state.rivalHand.filter((card) => card !== chosen)];
  const bonus = state.rival.damageBonus || 0;
  state.intent = {
    card: chosen,
    damage: ['strike', 'pierce', 'drain'].includes(chosen.kind) ? chosen.power + bonus : 0,
    guard: chosen.kind === 'guard' ? chosen.power : 0,
    heal: chosen.kind === 'mend' ? chosen.power : (chosen.heal || 0),
    pierces: chosen.kind === 'pierce',
  };
  return state.intent;
}

export function describeIntent(intent) {
  if (!intent) return 'The Warden is thinking…';
  const parts = [];
  if (intent.damage > 0) parts.push(`strike you for ${intent.damage}${intent.pierces ? ' through Guard' : ''}`);
  if (intent.guard > 0) parts.push(`gain ${intent.guard} Guard`);
  if (intent.heal > 0) parts.push(`heal ${intent.heal}`);
  return `Intent: ${intent.card.name} — will ${parts.join(' and ') || 'wait'}.`;
}

// Executes the announced intent exactly as shown. Returns a summary the
// table uses for its damage flash and log line.
export function executeRivalIntent(state, applyDamage, heal) {
  const intent = state.intent;
  if (!intent) return { damageDealt: 0, healed: 0, guarded: 0 };
  let damageDealt = 0;
  if (intent.damage > 0) {
    damageDealt = applyDamage(state.player, intent.damage, intent.pierces);
  }
  if (intent.guard > 0) state.rival.block += intent.guard;
  let healed = 0;
  if (intent.heal > 0) healed = heal(state.rival, intent.heal);
  state.rivalHand = state.rivalHand.filter((card) => card !== intent.card);
  state.intent = null;
  return { damageDealt, healed, guarded: intent.guard, cardName: intent.card.name };
}
