// render.js — draws every screen of Emberfall as DOM: the title with
// its how-to panel, the duel table with both hands face-up, the reward
// draft between Wardens, and the victory and defeat screens.

import { SUITS, kindLabel } from './cards.js';
import { canAfford, previewCardEffect, suitsPlayedThisTurn } from './rules.js';
import { describeIntent } from './ai.js';

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export function cardFaceHtml(card, options = {}) {
  const suit = SUITS[card.suit];
  const classes = [
    'card', `suit-${card.suit}`,
    options.small ? 'card-small' : '',
    options.playable ? 'card-playable' : '',
    options.dimmed ? 'card-dimmed' : '',
    options.intent ? 'card-intent' : '',
    options.dealt ? 'card-dealt' : '',
  ].join(' ');
  const keyHint = options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : '';
  const preview = options.preview ? `<div class="card-preview">${escapeHtml(options.preview)}</div>` : '';
  return `
  <article class="${classes}" data-uid="${card.uid}" style="--suit:${suit.colour};--suit-deep:${suit.deep};${options.style || ''}"
      ${options.action ? `data-action="${options.action}" role="button" tabindex="0"` : ''}>
    <header class="card-top">
      <span class="card-cost" title="Energy cost">${card.cost}</span>
      <span class="card-suit-glyph">${suit.glyph}</span>
      ${keyHint}
    </header>
    <div class="card-art"><span class="card-art-glyph">${suit.glyph}</span></div>
    <h3 class="card-name">${escapeHtml(card.name)}</h3>
    <div class="card-kind">${suit.name} · ${kindLabel(card.kind)}</div>
    <p class="card-text">${escapeHtml(card.text)}</p>
    <div class="card-power">${card.power}</div>
    ${preview}
  </article>`;
}

function lifeBarHtml(fighter, label) {
  const percent = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  const guard = fighter.block > 0 ? `<span class="guard-badge">◆ Guard ${fighter.block}</span>` : '';
  return `
  <div class="life-panel">
    <div class="life-label">${escapeHtml(label)} ${guard}</div>
    <div class="life-bar"><div class="life-fill" style="width:${percent}%"></div>
      <span class="life-numbers">${fighter.hp} / ${fighter.maxHp} LIFE</span>
    </div>
  </div>`;
}

function energyPipsHtml(state) {
  let pips = '';
  for (let i = 0; i < Math.max(state.maxEnergy, state.energy); i += 1) {
    pips += `<span class="energy-pip ${i < state.energy ? 'energy-full' : ''}"></span>`;
  }
  return `<div class="energy-row"><span class="energy-label">ENERGY ${state.energy}</span>${pips}</div>`;
}

function chainMeterHtml(state) {
  const suits = suitsPlayedThisTurn(state);
  const pips = Object.values(SUITS).map((suit) => `
    <span class="triad-pip ${suits.has(suit.id) ? 'triad-lit' : ''}" style="--suit:${suit.colour}">${suit.glyph} ${suit.name}</span>
  `).join('');
  const chain = state.chainLength >= 1
    ? `<span class="chain-count">CHAIN ×${state.chainLength + 1} — next ${SUITS[state.lastSuitPlayed].name} card +${(state.chainLength + 1) * 2}</span>`
    : '<span class="chain-count chain-idle">▲+●+◆ = TRIAD burst</span>';
  return `<div class="chain-meter">${pips}${chain}</div>`;
}

export function renderTitleScreen(stage, state, demoCards) {
  const fan = demoCards.map((card, index) => `
    <div class="title-fan-card" style="transform:rotate(${(index - 1) * 9}deg) translateY(${Math.abs(index - 1) * 14}px)">
      ${cardFaceHtml(card)}
    </div>`).join('');
  stage.innerHTML = `
  <section class="screen title-screen">
    <div class="title-left">
      <div class="title-kicker">▲ ● ◆ &nbsp;A CARD DUEL IN THREE SUITS</div>
      <h1 class="game-title">EMBERFALL</h1>
      <p class="title-tagline">Out-read three Wardens whose hands lie face-up.<br>
      Chain a suit, complete the Triad, and never waste a turn.</p>
      <div class="difficulty-row" role="group" aria-label="Difficulty">
        ${['story', 'standard', 'brutal'].map((id) => `
          <button class="difficulty-button ${state.difficulty.id === id ? 'difficulty-chosen' : ''}"
            data-action="difficulty" data-value="${id}">${id[0].toUpperCase() + id.slice(1)}</button>`).join('')}
      </div>
      <button class="start-button" data-action="start">▶ &nbsp;START THE DUEL</button>
      <p class="title-controls">Click a card or press 1–8 to play · Enter ends your turn · K kindles a card for Energy</p>
    </div>
    <div class="title-right">
      <div class="title-fan">${fan}</div>
      <aside class="how-to-panel">
        <h2>HOW TO PLAY</h2>
        <ul>
          <li><b>Spend Energy</b> to play cards. Strikes hurt, Guard soaks, Tide draws and mends.</li>
          <li><b>Chain:</b> same suit twice in a row — each link adds +2 power.</li>
          <li><b>Triad:</b> play ▲ Ember, ● Tide and ◆ Thorn in one turn for a 6-damage burst.</li>
          <li><b>Read the Intent:</b> the Warden announces its next card. Guard it, race it, or heal past it.</li>
          <li><b>Kindle:</b> burn a card from hand for +1 Energy when the perfect play is one short.</li>
          <li>Defeat all <b>three Wardens</b>. Draft a new card after each victory.</li>
        </ul>
      </aside>
    </div>
  </section>`;
}

export function renderDuelTable(stage, state) {
  const rivalCards = state.rivalHand.map((card, index) => cardFaceHtml(card, {
    small: true,
    intent: index === 0,
  })).join('');
  // A five-card hand fans wide and readable; a swollen hand overlaps
  // tighter so eight cards still fit the table.
  const handOverlap = state.hand.length <= 5 ? -8 : state.hand.length <= 6 ? -30 : -48;
  const handCards = state.hand.map((card, index) => cardFaceHtml(card, {
    playable: !state.busy && (state.kindleMode || canAfford(state, card)),
    dimmed: !state.kindleMode && !canAfford(state, card),
    dealt: true,
    keyHint: index + 1,
    action: 'play-card',
    style: index === 0 ? '' : `margin-left:${handOverlap}px`,
    preview: state.kindleMode ? 'Kindle: +1 Energy' : previewCardEffect(state, card),
  })).join('');
  const played = state.playedPile.slice(-3).map((card) => cardFaceHtml(card, { small: true })).join('')
    || '<div class="played-empty">Cards you play land here</div>';
  const logLines = state.log.map((line) => `<div class="log-line">${escapeHtml(line)}</div>`).join('');
  const fx = state.fx.map((item) => `<div class="fx-float fx-${item.side}">${escapeHtml(item.text)}</div>`).join('');
  stage.innerHTML = `
  <section class="screen table-screen ${state.shaking ? 'table-shaking' : ''}">
    <header class="table-topbar">
      <div class="rival-identity">
        <span class="rival-portrait" style="--suit:${state.rival.colour}">${state.rival.glyph}</span>
        <div>
          <div class="rival-name">${escapeHtml(state.rival.name)}</div>
          <div class="rival-title">${escapeHtml(state.rival.title)} · hand face-up, next card ringed</div>
        </div>
      </div>
      ${lifeBarHtml(state.rival, 'WARDEN LIFE')}
      <div class="round-badge">ROUND ${state.round} / 3<br><span>SCORE ${state.score}</span></div>
    </header>

    <div class="rival-hand-row">${rivalCards}
      <div class="pile-counts">Warden deck<br><b>${Math.max(0, 18 - state.turn * 2)}</b> cards</div>
    </div>

    <div class="table-middle">
      <div class="intent-banner">${escapeHtml(describeIntent(state.intent))}</div>
      ${chainMeterHtml(state)}
      <div class="played-row">${played}</div>
      <aside class="duel-log">${logLines}</aside>
      ${fx}
    </div>

    <footer class="table-bottombar">
      <div class="player-panel">
        ${lifeBarHtml(state.player, 'YOUR LIFE')}
        ${energyPipsHtml(state)}
        <div class="pile-counts">Deck <b>${state.deck.length}</b> · Discard <b>${state.discard.length}</b> · Turn ${state.turn}</div>
      </div>
      <div class="player-hand-row">${handCards || '<div class="played-empty">Your hand is empty — end the turn to draw.</div>'}</div>
      <div class="turn-buttons">
        <button class="kindle-button ${state.kindleMode ? 'kindle-armed' : ''}" data-action="kindle" ${state.busy ? 'disabled' : ''}>
          🔥 KINDLE<br><span>burn a card, +1 Energy (K)</span></button>
        <button class="end-turn-button" data-action="end-turn" ${state.busy ? 'disabled' : ''}>
          END TURN ▶<br><span>Enter · draw up to 5</span></button>
      </div>
    </footer>
  </section>`;
}

export function renderRewardDraft(stage, state) {
  const choices = state.rewardChoices.map((card, index) => `
    <div class="reward-choice" data-action="reward" data-value="${card.id}" role="button" tabindex="0">
      ${cardFaceHtml(card, { keyHint: index + 1 })}
      <div class="reward-caption">Add to your deck</div>
    </div>`).join('');
  stage.innerHTML = `
  <section class="screen draft-screen">
    <h1 class="draft-title">WARDEN FALLEN</h1>
    <p class="draft-subtitle">Round ${state.round} cleared · Score ${state.score} · Your life ${state.player.hp} / ${state.player.maxHp}
      (the Fall restores 8). Choose one card for the next Warden:</p>
    <div class="reward-row">${choices}</div>
    <p class="title-controls">Click a card, or press 1–3</p>
  </section>`;
}

export function renderVictoryScreen(stage, state) {
  const confetti = Array.from({ length: 42 }, (_, i) => {
    const colours = ['#ff7a3c', '#3ec6e0', '#7ed957', '#ffd166'];
    return `<span class="confetti-piece" style="left:${(i * 37) % 100}%;background:${colours[i % 4]};
      animation-delay:${(i % 14) * 0.18}s;transform:rotate(${i * 47}deg)"></span>`;
  }).join('');
  stage.innerHTML = `
  <section class="screen end-screen victory-screen">
    ${confetti}
    <div class="end-glyphs">▲ ● ◆</div>
    <h1 class="end-title victory-title">VICTORY</h1>
    <p class="end-subtitle">All three Wardens have fallen. The Emberfall is yours.</p>
    ${endStatsHtml(state)}
    <button class="start-button" data-action="restart">▶ &nbsp;PLAY AGAIN</button>
    <p class="title-controls">Press Enter to duel again</p>
  </section>`;
}

export function renderDefeatScreen(stage, state) {
  stage.innerHTML = `
  <section class="screen end-screen defeat-screen">
    <div class="end-glyphs end-glyphs-dim">◆ ● ▲</div>
    <h1 class="end-title defeat-title">DEFEATED</h1>
    <p class="end-subtitle">${escapeHtml(state.rival.name)} still holds the Fall.
      Read the Intent, guard the big strike, and chain harder next time.</p>
    ${endStatsHtml(state)}
    <button class="start-button" data-action="restart">▶ &nbsp;TRY AGAIN</button>
    <p class="title-controls">Press Enter to duel again</p>
  </section>`;
}

function endStatsHtml(state) {
  return `
  <div class="end-stats">
    <div><b>${state.score}</b><span>FINAL SCORE</span></div>
    <div><b>Round ${state.round} / 3</b><span>WARDENS FACED</span></div>
    <div><b>${state.stats.cardsPlayed}</b><span>CARDS PLAYED</span></div>
    <div><b>${state.stats.biggestHit}</b><span>BIGGEST HIT</span></div>
    <div><b>${state.stats.triads}</b><span>TRIADS</span></div>
    <div><b>${state.difficulty.label}</b><span>DIFFICULTY</span></div>
  </div>`;
}
