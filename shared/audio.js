// Suara bicara (klip rekaman, dengan suara bawaan perangkat sebagai cadangan) dan efek suara.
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

// --- Klip rekaman -----------------------------------------------------------
// Satu paket per bahasa. Bila paket atau klipnya tidak ada, suara bawaan dipakai.
const packs = {};
const decoded = new Map();
let nodes = [];
let turn = 0;
let busyUntil = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const packsReady = fetch('assets/suara/index.json')
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`suara ${r.status}`))))
  .then((index) => Promise.all(Object.entries(index).map(async ([code, { file, clips }]) => {
    const res = await fetch(`assets/suara/${file}`);
    if (!res.ok) throw new Error(`suara ${res.status}`);
    packs[code] = { data: await res.arrayBuffer(), clips };
  })))
  .catch((err) => console.warn('Memakai suara bawaan', err));

async function clip(code, text) {
  const key = `${code}:${text}`;
  if (decoded.has(key)) return decoded.get(key);
  const [at, length] = packs[code].clips[text];
  const buffer = await ac.decodeAudioData(packs[code].data.slice(at, at + length));
  // Buang hening di awal dan akhir supaya potongan kalimat tersambung rapat.
  const wave = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < wave.length; i++) peak = Math.max(peak, Math.abs(wave[i]));
  const floor = peak * 0.02;
  let from = 0;
  let to = wave.length - 1;
  while (from < to && Math.abs(wave[from]) < floor) from++;
  while (to > from && Math.abs(wave[to]) < floor) to--;
  const pad = buffer.sampleRate * 0.03;
  const start = Math.max(0, from - pad) / buffer.sampleRate;
  const end = Math.min(wave.length, to + pad * 2) / buffer.sampleRate;
  const result = { buffer, start, length: end - start, gain: peak ? Math.min(3, 0.9 / peak) : 1 };
  decoded.set(key, result);
  if (decoded.size > 80) decoded.delete(decoded.keys().next().value);
  return result;
}

async function playClips(items, mine) {
  await Promise.race([packsReady, wait(1500)]);
  if (mine !== turn) return true;
  if (!ac || !items.every(([code, text]) => packs[code]?.clips[text])) return false;
  if (ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), wait(500)]);
  if (ac.state !== 'running') return mine !== turn;
  const parts = await Promise.all(items.map(([code, text]) => clip(code, text)));
  if (mine !== turn) return true;
  let at = ac.currentTime + 0.03;
  parts.forEach((p, i) => {
    const node = ac.createBufferSource();
    const gain = ac.createGain();
    node.buffer = p.buffer;
    gain.gain.value = p.gain;
    node.connect(gain).connect(ac.destination);
    node.start(at, p.start, p.length);
    nodes.push(node);
    at += p.length + (/[.!?]$/.test(items[i][1]) ? 0.25 : 0.09);
  });
  busyUntil = performance.now() + (at - ac.currentTime) * 1000;
  return true;
}

export const audioContext = () => ac;
export const isSpeaking = () => performance.now() < busyUntil || Boolean(synth && (synth.speaking || synth.pending));

export function stopSpeech() {
  turn++;
  busyUntil = 0;
  nodes.forEach((n) => { try { n.stop(); } catch { /* sudah selesai */ } });
  nodes = [];
  live = [];
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

/**
 * say({id, en})               : bahasa aktif
 * say({id, en}, ['id','en'])  : dua bahasa berurutan
 * say([{id,en}, {id,en}])     : beberapa potongan berurutan (boleh bersarang)
 */
export function say(text, langs = [lang()]) {
  stopSpeech();
  const mine = turn;
  const items = [text].flat(Infinity)
    .flatMap((part) => (part.langs || langs).map((code) => [code, typeof part === 'string' ? part : part[code]]));
  busyUntil = performance.now() + 2500; // sedang disiapkan
  playClips(items, mine)
    .catch((err) => { console.warn('Klip gagal diputar', err); return false; })
    .then((played) => {
      if (played || mine !== turn) return;
      busyUntil = 0;
      speak(items);
    });
}

function speak(items) {
  if (!synth) return;
  for (const [code, text] of items) {
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(code);
    if (voice) u.voice = voice;
    u.lang = code === 'id' ? 'id-ID' : 'en-US';
    u.rate = 0.88;
    u.pitch = 1.12;
    live.push(u);
    synth.speak(u);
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

export function pauseAudio(paused) {
  if (ac) (paused ? ac.suspend() : ac.resume()).catch(() => {});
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
  step: (i) => tone(360 + (i % 8) * 40, 0, 0.07, { type: 'triangle', vol: 0.08 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.32, { type: 'triangle', vol: 0.2 })),
};
