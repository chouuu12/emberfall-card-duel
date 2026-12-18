// audio.js — every sound is synthesised with WebAudio; no audio files.
// Short plucks and thuds give dealt cards weight and hits a landing.

let audioContext = null;

function ensureAudioContext() {
  if (!audioContext) {
    const Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return null;
    audioContext = new Constructor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(frequency, duration, type, volume, slideTo) {
  const context = ensureAudioContext();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

export function playDealSound() {
  playTone(520, 0.09, 'triangle', 0.05, 340);
}

export function playCardSound(suit) {
  const base = { ember: 392, tide: 330, thorn: 262 }[suit] || 330;
  playTone(base, 0.16, 'triangle', 0.09, base * 1.5);
}

export function playHitSound(big) {
  playTone(big ? 140 : 190, 0.22, 'sawtooth', 0.08, 60);
}

export function playGuardSound() {
  playTone(220, 0.18, 'sine', 0.09, 440);
}

export function playTriadSound() {
  [523, 659, 784].forEach((note, index) => {
    setTimeout(() => playTone(note, 0.28, 'triangle', 0.09), index * 90);
  });
}

export function playVictoryFanfare() {
  [392, 523, 659, 784, 1046].forEach((note, index) => {
    setTimeout(() => playTone(note, 0.42, 'triangle', 0.1), index * 140);
  });
}

export function playDefeatSound() {
  [330, 262, 196, 147].forEach((note, index) => {
    setTimeout(() => playTone(note, 0.4, 'sine', 0.09), index * 170);
  });
}
