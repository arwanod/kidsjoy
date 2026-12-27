// Suara bicara (bawaan perangkat) dan efek suara (dibuat langsung, tanpa file audio).
import { lang } from './i18n.js';

const synth = window.speechSynthesis;
let voices = [];
let live = []; // referensi dipegang supaya Safari tidak membuang ucapan di tengah jalan
let ac = null;
let speechUnlocked = false;

function refreshVoices() {
  voices = synth ? synth.getVoices() : [];
}
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
}

const PREFERRED = {
  id: ['damayanti', 'gadis', 'google bahasa indonesia', 'andika'],
  en: ['samantha', 'ava', 'allison', 'google us english', 'zira', 'karen'],
};

function pickVoice(code) {
  if (!voices.length) refreshVoices();
  const same = voices.filter((v) => v.lang.toLowerCase().startsWith(code));
  for (const name of PREFERRED[code]) {
    const hit = same.find((v) => v.name.toLowerCase().includes(name));
    if (hit) return hit;
  }
  return same.find((v) => v.default) || same[0] || null;
}

export function stopSpeech() {
  live = [];
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

/**
 * say({id, en})               : bahasa aktif
 * say({id, en}, ['id','en'])  : dua bahasa berurutan
 * say([{id,en}, {id,en}])     : beberapa kalimat berurutan
 */
export function say(text, langs = [lang()]) {
  if (!synth) return;
  stopSpeech();
  const parts = Array.isArray(text) ? text : [text];
  for (const part of parts) {
    for (const code of part.langs || langs) {
      const u = new SpeechSynthesisUtterance(typeof part === 'string' ? part : part[code]);
      const voice = pickVoice(code);
      if (voice) u.voice = voice;
      u.lang = code === 'id' ? 'id-ID' : 'en-US';
      u.rate = 0.88;
      u.pitch = 1.12;
      live.push(u);
      synth.speak(u);
    }
  }
}

// Safari hanya mengizinkan suara setelah ada sentuhan.
export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ac = new AC();
    try {
      // iOS 17+: efek suara tetap terdengar walau iPad dalam mode senyap.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* tidak didukung: abaikan */ }
  }
  if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  if (synth && !speechUnlocked) {
    speechUnlocked = true;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  }
}

function tone(freq, start, dur, { type = 'sine', vol = 0.2, to } = {}) {
  if (!ac || ac.state !== 'running') return;
  const at = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

export const sfx = {
  tap: () => tone(520, 0, 0.09, { type: 'triangle', vol: 0.12 }),
  pop: () => { tone(700, 0, 0.12, { type: 'square', vol: 0.1, to: 120 }); tone(1400, 0, 0.05, { vol: 0.12 }); },
  good: () => { tone(660, 0, 0.16, { type: 'triangle' }); tone(990, 0.1, 0.28, { type: 'triangle' }); },
  oops: () => tone(300, 0, 0.26, { type: 'sine', vol: 0.16, to: 190 }),
  jump: () => tone(300, 0, 0.24, { type: 'triangle', vol: 0.16, to: 760 }),
  star: () => { tone(1320, 0, 0.12, { vol: 0.12 }); tone(1760, 0.08, 0.22, { vol: 0.12 }); },
  flip: () => tone(420, 0, 0.09, { type: 'triangle', vol: 0.12, to: 620 }),
  note: (i) => tone(440 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12) * 2 ** (Math.floor(i / 5) % 2), 0, 0.2, { type: 'triangle', vol: 0.09 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.32, { type: 'triangle', vol: 0.2 })),
};
