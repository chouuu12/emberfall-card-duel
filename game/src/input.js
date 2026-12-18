// input.js — mouse and keyboard controls. Everything the mouse can do,
// the keyboard can do too: number keys play cards, Enter ends the turn,
// K arms Kindle mode, and Enter restarts from an end screen.

export function bindMouseControls(stage, handlers) {
  stage.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'play-card') handlers.playCardByUid(target.dataset.uid);
    else if (action === 'end-turn') handlers.endTurn();
    else if (action === 'kindle') handlers.toggleKindle();
    else if (action === 'start') handlers.startDuel();
    else if (action === 'restart') handlers.restartDuel();
    else if (action === 'difficulty') handlers.chooseDifficulty(target.dataset.value);
    else if (action === 'reward') handlers.chooseReward(target.dataset.value);
  });
}

export function bindKeyboardControls(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '8') handlers.playCardAtIndex(Number(key) - 1);
    else if (key === 'enter' || key === ' ') handlers.confirmOrEndTurn();
    else if (key === 'k') handlers.toggleKindle();
    else if (key === 'escape') handlers.cancelKindle();
  });
}
