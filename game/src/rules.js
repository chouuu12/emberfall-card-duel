// rules.js — how Emberfall scores a play: suit chains, the three-suit
// Triad, Guard soaking damage, and what a card will do before you commit.

export const CHAIN_BONUS_PER_LINK = 2;
export const TRIAD_BURST_DAMAGE = 6;
export const KINDLE_ENERGY_GAIN = 1;
export const HAND_LIMIT = 8;

// Playing the same suit twice in a row links a chain: the second card
// gains +2, the third +4, and so on. Switching suit breaks the chain —
// unless the switch completes the Triad below.
export function chainBonusFor(state, card) {
  if (state.lastSuitPlayed === card.suit) {
    return (state.chainLength) * CHAIN_BONUS_PER_LINK;
  }
  return 0;
}

export function suitsPlayedThisTurn(state) {
  return new Set(state.playedThisTurn.map((card) => card.suit));
}

// One Ember, one Tide and one Thorn in a single turn: the Triad bursts
// for extra damage and draws a card. Checked before the card lands, so
// the card that completes it is the one that triggers it.
export function completesTriad(state, card) {
  const suits = suitsPlayedThisTurn(state);
  if (suits.has(card.suit) || state.triadUsedThisTurn) return false;
  suits.add(card.suit);
  return suits.size === 3;
}

export function previewCardEffect(state, card) {
  const bonus = chainBonusFor(state, card);
  const triad = completesTriad(state, card);
  const lines = [];
  if (card.kind === 'strike' || card.kind === 'pierce' || card.kind === 'drain') {
    lines.push(`${card.power + bonus} damage${card.kind === 'pierce' ? ' through Guard' : ''}`);
  }
  if (card.kind === 'guard') lines.push(`${card.power + bonus} Guard`);
  if (card.kind === 'mend') lines.push(`heal ${card.power + bonus}`);
  if (card.kind === 'surge') lines.push(`draw ${card.power}`);
  if (card.draw) lines.push(`draw ${card.draw}`);
  if (card.heal) lines.push(`heal ${card.heal}`);
  if (bonus > 0) lines.push(`chain +${bonus}`);
  if (triad) lines.push(`TRIAD +${TRIAD_BURST_DAMAGE}!`);
  return lines.join(' · ');
}

// Guard soaks damage first; pierce skips it entirely. Returns how much
// life was actually lost so the table can flash the right number.
export function applyDamageThroughGuard(fighter, amount, piercesGuard) {
  let remaining = amount;
  if (!piercesGuard && fighter.block > 0) {
    const soaked = Math.min(fighter.block, remaining);
    fighter.block -= soaked;
    remaining -= soaked;
  }
  fighter.hp = Math.max(0, fighter.hp - remaining);
  return remaining;
}

export function healFighter(fighter, amount) {
  const before = fighter.hp;
  fighter.hp = Math.min(fighter.maxHp, fighter.hp + amount);
  return fighter.hp - before;
}

export function scoreForRoundWin(round, hpLeft, turnsTaken) {
  return round * 100 + hpLeft * 5 + Math.max(0, 60 - turnsTaken * 4);
}

export function canAfford(state, card) {
  return card.cost <= state.energy;
}
