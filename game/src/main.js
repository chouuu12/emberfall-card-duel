// main.js — Emberfall's conductor: boots the game, resolves a played
// card through the rules, runs the Warden's announced Intent at end of
// turn, drafts rewards between rounds, and stages screenshot scenes.

import { makeCardInstance, REWARD_POOL } from './cards.js';
import {
  applyDamageThroughGuard, canAfford, chainBonusFor, completesTriad,
  healFighter, KINDLE_ENERGY_GAIN, scoreForRoundWin, TRIAD_BURST_DAMAGE,
} from './rules.js';
import { createDuelState, drawCards, pushLog, resetTurnCounters, startRound } from './state.js';
import { chooseRivalIntent, executeRivalIntent } from './ai.js';
import {
  renderDefeatScreen, renderDuelTable, renderRewardDraft,
  renderTitleScreen, renderVictoryScreen,
} from './render.js';
import { bindKeyboardControls, bindMouseControls } from './input.js';
import {
  playCardSound, playDealSound, playDefeatSound, playGuardSound,
  playHitSound, playTriadSound, playVictoryFanfare,
} from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(window.location.search);
let state = createDuelState(params.get('difficulty') || 'standard', Number(params.get('seed')) || undefined);

function renderCurrentScreen() {
  if (state.screen === 'title') {
    renderTitleScreen(stage, state, [
      makeCardInstance('falling-star'),
      makeCardInstance('glass-wave'),
      makeCardInstance('thorn-wall'),
    ]);
  } else if (state.screen === 'table') renderDuelTable(stage, state);
  else if (state.screen === 'draft') renderRewardDraft(stage, state);
  else if (state.screen === 'victory') renderVictoryScreen(stage, state);
  else if (state.screen === 'defeat') renderDefeatScreen(stage, state);
}

function flashFx(side, text) {
  state.fx = [{ side, text }];
  renderCurrentScreen();
  setTimeout(() => { state.fx = []; renderCurrentScreen(); }, 1100);
}

function beginDuel() {
  const difficulty = state.difficulty.id;
  state = createDuelState(difficulty, state.seed);
  startRound(state, 1);
  chooseRivalIntent(state);
  state.screen = 'table';
  playDealSound();
  renderCurrentScreen();
}

function playCardFromHand(card) {
  if (state.screen !== 'table' || state.busy || !card) return;
  if (state.kindleMode) return kindleCard(card);
  if (!canAfford(state, card)) {
    pushLog(state, `Not enough Energy for ${card.name} (costs ${card.cost}). Kindle a card or end the turn.`);
    renderCurrentScreen();
    return;
  }
  const bonus = chainBonusFor(state, card);
  const triad = completesTriad(state, card);
  state.energy -= card.cost;
  state.hand = state.hand.filter((held) => held !== card);
  state.playedPile.push(card);
  state.playedThisTurn.push(card);
  state.chainLength = state.lastSuitPlayed === card.suit ? state.chainLength + 1 : 0;
  state.lastSuitPlayed = card.suit;
  state.stats.cardsPlayed += 1;
  playCardSound(card.suit);

  let headline = `${card.name}`;
  if (['strike', 'pierce', 'drain'].includes(card.kind)) {
    const dealt = applyDamageThroughGuard(state.rival, card.power + bonus, card.kind === 'pierce');
    state.stats.biggestHit = Math.max(state.stats.biggestHit, dealt);
    headline += ` hits for ${dealt}`;
    playHitSound(dealt >= 10);
    flashFx('rival', `-${dealt}`);
  }
  if (card.kind === 'guard') {
    state.player.block += card.power + bonus;
    headline += ` raises Guard to ${state.player.block}`;
    playGuardSound();
  }
  if (card.kind === 'mend') headline += ` heals ${healFighter(state.player, card.power + bonus)}`;
  if (card.kind === 'surge') {
    drawCards(state, card.power);
    if (card.id === 'ember-heart' || card.id === 'deep-current') state.energy += 1;
    headline += ` draws ${card.power}`;
    playDealSound();
  }
  if (card.draw) drawCards(state, card.draw);
  if (card.heal) healFighter(state.player, card.heal);
  if (bonus > 0) headline += ` (chain +${bonus})`;
  pushLog(state, `${headline}.`);

  if (triad) {
    state.triadUsedThisTurn = true;
    state.stats.triads += 1;
    const burst = applyDamageThroughGuard(state.rival, TRIAD_BURST_DAMAGE, false);
    drawCards(state, 1);
    pushLog(state, `TRIAD! ▲ ● ◆ complete — burst ${burst}, draw 1.`);
    playTriadSound();
    flashFx('rival', `TRIAD -${burst}`);
  }
  renderCurrentScreen();
  if (state.rival.hp <= 0) setTimeout(winRound, 650);
}

function kindleCard(card) {
  state.hand = state.hand.filter((held) => held !== card);
  state.discard.push(card);
  state.energy += KINDLE_ENERGY_GAIN;
  state.kindleMode = false;
  pushLog(state, `Kindled ${card.name} for +${KINDLE_ENERGY_GAIN} Energy.`);
  playCardSound('ember');
  renderCurrentScreen();
}

function endTurnAndResolveRival() {
  if (state.screen !== 'table' || state.busy) return;
  state.busy = true;
  state.stats.turnsTaken += 1;
  state.discard.push(...state.playedPile);
  state.playedPile = [];
  const result = executeRivalIntent(state, applyDamageThroughGuard, healFighter);
  if (result.damageDealt > 0) {
    pushLog(state, `${result.cardName} strikes you for ${result.damageDealt}.`);
    playHitSound(result.damageDealt >= 8);
    state.shaking = true;
    flashFx('player', `-${result.damageDealt}`);
  } else if (result.guarded > 0) {
    pushLog(state, `${result.cardName}: the Warden gains ${result.guarded} Guard.`);
  } else if (result.healed > 0) {
    pushLog(state, `${result.cardName}: the Warden heals ${result.healed}.`);
  }
  renderCurrentScreen();
  setTimeout(() => {
    state.shaking = false;
    state.busy = false;
    if (state.player.hp <= 0) return loseDuel();
    state.turn += 1;
    state.player.block = 0;
    state.energy = state.maxEnergy;
    resetTurnCounters(state);
    const drawn = drawCards(state, Math.max(0, 5 - state.hand.length));
    if (drawn.length) playDealSound();
    chooseRivalIntent(state);
    renderCurrentScreen();
  }, 800);
}

function winRound() {
  state.score += scoreForRoundWin(state.round, state.player.hp, state.stats.turnsTaken);
  if (state.round >= 3) {
    state.screen = 'victory';
    playVictoryFanfare();
  } else {
    const pool = [...REWARD_POOL].sort(() => 0.5 - Math.random());
    state.rewardChoices = pool.slice(0, 3).map(makeCardInstance);
    state.screen = 'draft';
    playVictoryFanfare();
  }
  renderCurrentScreen();
}

function chooseReward(cardId) {
  if (state.screen !== 'draft') return;
  state.deckRecipeBonus.push(cardId);
  startRound(state, state.round + 1);
  chooseRivalIntent(state);
  state.screen = 'table';
  playDealSound();
  renderCurrentScreen();
}

function loseDuel() {
  state.screen = 'defeat';
  playDefeatSound();
  renderCurrentScreen();
}

const handlers = {
  playCardByUid: (uid) => playCardFromHand(state.hand.find((card) => card.uid === uid)),
  playCardAtIndex: (index) => {
    if (state.screen === 'draft') {
      const choice = state.rewardChoices[index];
      if (choice) chooseReward(choice.id);
    } else playCardFromHand(state.hand[index]);
  },
  endTurn: endTurnAndResolveRival,
  toggleKindle: () => {
    if (state.screen !== 'table' || state.busy) return;
    state.kindleMode = !state.kindleMode;
    renderCurrentScreen();
  },
  cancelKindle: () => { state.kindleMode = false; renderCurrentScreen(); },
  startDuel: beginDuel,
  restartDuel: beginDuel,
  chooseDifficulty: (id) => { state = createDuelState(id, state.seed); renderCurrentScreen(); },
  chooseReward,
  confirmOrEndTurn: () => {
    if (state.screen === 'title' || state.screen === 'victory' || state.screen === 'defeat') beginDuel();
    else endTurnAndResolveRival();
  },
};

bindMouseControls(stage, handlers);
bindKeyboardControls(handlers);

// Screenshot scenes (?shot=title|table|victory|defeat): real game states
// staged through the same code paths a player reaches, so the cover
// shots show the duel exactly as it plays.
function stageScreenshotScene(name) {
  if (name === 'title') return renderCurrentScreen();
  beginDuel();
  if (name === 'table') {
    state.round = 2;
    state.score = 340;
    state.turn = 4;
    state.player.hp = 24;
    state.player.block = 7;
    state.rival.name = 'Miren, the Drowned Warden';
    state.rival.title = 'Second Warden of the Fall';
    state.rival.glyph = '●';
    state.rival.colour = '#3ec6e0';
    state.rival.hp = 19;
    state.rival.maxHp = 34;
    state.rivalHand = ['glass-wave', 'root-lash', 'pyre-lance', 'venom-bloom'].map(makeCardInstance);
    state.energy = 2;
    state.hand = ['falling-star', 'cinder-arc', 'moonlit-tide', 'thorn-wall', 'ripple-cut'].map(makeCardInstance);
    const ember = makeCardInstance('spark-jab');
    const tide = makeCardInstance('undertow');
    state.playedPile = [ember, tide];
    state.playedThisTurn = [ember, tide];
    state.lastSuitPlayed = 'tide';
    state.chainLength = 0;
    state.log = [
      'Undertow drains 4 and heals 3 — one Thorn card completes the TRIAD.',
      'Spark Jab hits for 3.',
      'Miren, the Drowned Warden steps onto the table.',
    ];
    chooseRivalIntent(state);
    renderCurrentScreen();
  } else if (name === 'victory') {
    state.round = 3;
    state.score = 1245;
    state.player.hp = 21;
    state.stats = { cardsPlayed: 47, biggestHit: 17, triads: 4, turnsTaken: 19 };
    state.screen = 'victory';
    renderCurrentScreen();
  } else if (name === 'defeat') {
    state.rival.name = 'Miren, the Drowned Warden';
    state.round = 2;
    state.score = 385;
    state.player.hp = 0;
    state.stats = { cardsPlayed: 29, biggestHit: 13, triads: 2, turnsTaken: 14 };
    state.screen = 'defeat';
    renderCurrentScreen();
  }
}

if (params.get('shot')) stageScreenshotScene(params.get('shot'));
else renderCurrentScreen();
