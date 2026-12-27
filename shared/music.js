// Musik latar: satu lagu per suasana, diputar berulang tanpa jeda dan mengecil saat ada ucapan.
import { audioContext, isSpeaking } from './audio.js';
import { load, save } from './store.js';

const VOLUME = 0.024; // kenyaringan rata-rata (RMS) semua lagu, jauh di bawah suara bicara
const DUCK = 0.35; // sisa volume saat ada ucapan
const BLEND = 1; // detik peleburan di sambungan loop
const KEEP = 2; // lagu yang disimpan siap putar; satu lagu memakai sekitar 20 MB memori

const ready = new Map();
let tracks = null;
let mood = null; // suasana yang diminta halaman
let now = null; // { mood, node, gain, level }
let turn = 0;
let timer = 0;

const index = () => (tracks ??= fetch('assets/musik/index.json')
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`musik ${r.status}`))))
  .catch((err) => { tracks = null; throw err; }));

/** Lagu siap putar. Akhir loop dileburkan ke awalnya, jadi lompatannya tidak terdengar. */
export function prepare(ac, name) {
  if (!ready.has(name)) {
    const track = build(ac, name);
    track.catch(() => ready.delete(name)); // boleh dicoba lagi nanti
    ready.set(name, track);
    if (ready.size > KEEP) ready.delete(ready.keys().next().value);
  }
  return ready.get(name);
}

async function build(ac, name) {
  const info = (await index())[name];
  const res = await fetch(`assets/musik/${info.file}`);
  if (!res.ok) throw new Error(`musik ${res.status}`);
  const buffer = await ac.decodeAudioData(await res.arrayBuffer());
  const rate = buffer.sampleRate;
  const end = Math.round((info.start + info.length) * rate);
  const loop = Math.round(info.length * rate);
  const n = Math.round(BLEND * rate);
  let sum = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const wave = buffer.getChannelData(c);
    for (let i = 0; i < n; i++) {
      const k = ((i / n) * Math.PI) / 2;
      const at = end - n + i;
      wave[at] = wave[at] * Math.cos(k) + wave[at - loop] * Math.sin(k);
    }
    for (let i = 0; i < end; i += 16) sum += wave[i] ** 2;
  }
  const rms = Math.sqrt(sum / ((end / 16) * buffer.numberOfChannels)) || 1;
  return { buffer, loopStart: (end - loop) / rate, loopEnd: end / rate, level: VOLUME / rms };
}

export function source(ac, track) {
  const node = ac.createBufferSource();
  const gain = ac.createGain();
  node.buffer = track.buffer;
  node.loop = true;
  node.loopStart = track.loopStart;
  node.loopEnd = track.loopEnd;
  gain.gain.value = 0;
  node.connect(gain).connect(ac.destination);
  return { node, gain, level: track.level };
}

function fadeOut() {
  if (!now) return;
  const ac = audioContext();
  now.gain.gain.cancelScheduledValues(ac.currentTime);
  now.gain.gain.setTargetAtTime(0, ac.currentTime, 0.25);
  now.node.stop(ac.currentTime + 1.5);
  now = null;
  clearInterval(timer);
}

async function update() {
  const ac = audioContext();
  const want = isMusicOn() ? mood : null;
  if (!ac || now?.mood === want) return;
  const mine = ++turn;
  fadeOut();
  if (!want) return;
  try {
    const track = await prepare(ac, want);
    if (mine !== turn) return;
    now = { mood: want, ...source(ac, track) };
    now.node.start();
    let ducked = null;
    const follow = () => {
      const talking = isSpeaking();
      if (!now || talking === ducked) return;
      // Mengecil cepat sebelum ucapan, kembali pelan-pelan sesudahnya.
      now.gain.gain.setTargetAtTime(now.level * (talking ? DUCK : 1), ac.currentTime, talking ? 0.08 : 0.6);
      ducked = talking;
    };
    clearInterval(timer);
    follow();
    timer = setInterval(follow, 100);
  } catch (err) {
    console.warn('Musik tidak bisa diputar', err);
  }
}

export const isMusicOn = () => load('music', true);
export function setMusicOn(on) {
  save('music', on);
  turn++; // batalkan lagu yang sedang disiapkan
  update();
}
/** Suasana halaman: 'menu', 'tenang', 'petualangan', atau null untuk hening. */
export function setMood(next) {
  mood = next;
  turn++;
  update();
}
/** Dipanggil setelah sentuhan: Safari baru mengizinkan suara sesudah itu. */
export function wakeMusic() {
  if (!now) update();
}
