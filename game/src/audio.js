// WebAudio sounds for Tide Maze: short oscillator tones only, no files,
// no network. One job: play a named blip when the game asks for it.
let audioContext = null;
let soundOn = true;

export function setSoundOn(value) {
  soundOn = value;
}

export function isSoundOn() {
  return soundOn;
}

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function playTone(freq, seconds, type, volume) {
  if (!soundOn) return;
  try {
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch (err) {
    // Sound is decoration; a blocked context must never stop the game.
  }
}

export function playEventSound(eventName) {
  if (eventName === 'pearl') playTone(880, 0.18, 'sine', 0.09);
  else if (eventName === 'win') {
    playTone(523, 0.16, 'sine', 0.09);
    setTimeout(() => playTone(659, 0.16, 'sine', 0.09), 130);
    setTimeout(() => playTone(784, 0.28, 'sine', 0.09), 260);
  } else if (eventName === 'flood') playTone(180, 0.22, 'triangle', 0.08);
  else if (eventName === 'whirlpool') playTone(320, 0.25, 'sawtooth', 0.05);
  else if (eventName === 'current') playTone(440, 0.12, 'sine', 0.06);
  else if (eventName === 'bump') playTone(120, 0.08, 'square', 0.04);
  else if (eventName === 'move') playTone(520, 0.05, 'sine', 0.035);
  else if (eventName === 'lost') playTone(220, 0.4, 'sawtooth', 0.06);
}
