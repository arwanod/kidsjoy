// Membuat klip suara Kidsjoy dengan ElevenLabs. Dijalankan di komputer, bukan di iPad.
//
//   node tools/suara/buat-suara.mjs suara            daftar suara di akunmu (tidak memakai kuota)
//   node tools/suara/buat-suara.mjs cek              hitung klip dan karakter (tidak memakai kuota)
//   node tools/suara/buat-suara.mjs buat             buat klip yang belum ada (memakai kuota)
//   node tools/suara/buat-suara.mjs ulang id-huruf-g buat ulang klip tertentu (memakai kuota)
//   node tools/suara/buat-suara.mjs coba            buat varian ejaan untuk klip sulit (memakai kuota)
//   node tools/suara/buat-suara.mjs pakai id-huruf-r=2   pakai varian nomor 2 (tidak memakai kuota)
//   node tools/suara/buat-suara.mjs pasang          gabungkan semua klip ke dalam app (tidak memakai kuota)
//
// API key dibaca dari folder pengguna, di luar proyek, supaya tidak ikut ke GitHub
// maupun terbagi lewat server WiFi.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { clips as ALL, VARIAN } from './daftar.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.KIDSJOY_OUT || path.join(HERE, 'hasil');
const SETTINGS = process.env.KIDSJOY_SETTINGS || path.join(os.homedir(), '.kidsjoy', 'elevenlabs.txt');
const API = process.env.KIDSJOY_API || 'https://api.elevenlabs.io';
const PARALLEL = 1; // ElevenLabs menolak (409) bila satu suara baru dipakai dua permintaan sekaligus
const TEMPLATE = `# Pengaturan suara Kidsjoy. Jangan bagikan file ini.
# Tempel API key setelah tanda = lalu simpan.
API_KEY=
# ID suara, didapat dari perintah "suara". Boleh lebih dari satu, pisahkan dengan koma, untuk dibandingkan.
VOICE_ID=
# Opsional: suara khusus klip Inggris. Kosong berarti memakai VOICE_ID juga.
VOICE_ID_EN=
MODEL=eleven_v4
# 0 sampai 1. Makin tinggi makin konsisten, makin rendah makin ekspresif.
STABILITY=0.5
`;

class Stop extends Error {}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function readSettings() {
  if (!fs.existsSync(SETTINGS)) {
    fs.mkdirSync(path.dirname(SETTINGS), { recursive: true });
    fs.writeFileSync(SETTINGS, TEMPLATE);
    throw new Stop(`File pengaturan baru dibuat:\n  ${SETTINGS}\nIsi API_KEY di sana, simpan, lalu jalankan lagi.`);
  }
  const conf = {};
  for (const line of fs.readFileSync(SETTINGS, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) conf[m[1]] = m[2];
  }
  if (!conf.API_KEY) throw new Stop(`API_KEY masih kosong di:\n  ${SETTINGS}`);
  const stability = Number(conf.STABILITY || 0.5);
  if (!(stability >= 0 && stability <= 1)) throw new Stop('STABILITY harus angka 0 sampai 1 (pakai titik, misalnya 0.5).');
  const list = (s) => (s || '').split(',').map((v) => v.trim()).filter(Boolean);
  const voices = list(conf.VOICE_ID);
  const voicesEn = list(conf.VOICE_ID_EN);
  const bad = [...voices, ...voicesEn].find((v) => !/^[A-Za-z0-9]+$/.test(v));
  if (bad) throw new Stop(`VOICE_ID tidak valid: ${bad}`);
  return { key: conf.API_KEY, voices, voicesEn: voicesEn.length ? voicesEn : voices, model: conf.MODEL || 'eleven_v4', stability };
}

async function call(conf, url, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + url, {
      method: body ? 'POST' : 'GET',
      headers: { 'xi-api-key': conf.key, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    });
    if (res.ok) return res;
    if (([409, 429].includes(res.status) || res.status >= 500) && attempt < 6) {
      console.log(`  ElevenLabs sibuk (${res.status}), mencoba lagi...`);
      await wait(attempt * 2000);
      continue;
    }
    const text = await res.text();
    let detail = text;
    try { const d = JSON.parse(text).detail; detail = d?.message || JSON.stringify(d); } catch { /* bukan JSON */ }
    const hint = res.status === 401 ? '\nPeriksa API key, izinnya (Text to Speech dan Voices), dan sisa kuota.' : '';
    throw new Stop(`ElevenLabs menolak (${res.status}): ${String(detail).slice(0, 300)}${hint}`);
  }
}

const spoken = (c) => c.ucap || c.text;
const fileOf = (voice, c) => path.join(OUT, voice, c.no ? 'varian' : '', `${c.key}${c.no ? `-${c.no}` : ''}.mp3`);
const variantsOf = (clip) => (VARIAN[clip.key] || []).map((ucap, i) => ({ ...clip, ucap, no: i + 1 }));

function writeIndex(conf) {
  if (!fs.existsSync(OUT)) return;
  const index = fs.readdirSync(OUT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => ({
    voice: d.name,
    clips: fs.readdirSync(path.join(OUT, d.name)).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)),
  }));
  const varian = ALL.flatMap(variantsOf).map((c) => {
    const voice = (c.lang === 'en' ? conf.voicesEn : conf.voices)[0];
    return { key: c.key, no: c.no, ucap: c.ucap, file: `${voice}/varian/${c.key}-${c.no}.mp3`, ada: Boolean(voice) && fs.existsSync(fileOf(voice, c)) };
  }).filter((c) => c.ada);
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ aktif: { id: conf.voices, en: conf.voicesEn }, suara: index, varian }, null, 1));
}

async function make(conf, jobs) {
  let done = 0;
  let failed = null;
  const queue = [...jobs];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (queue.length && !failed) {
      const { voice, clip } = queue.shift();
      try {
        const res = await call(conf, '/v1/text-to-dialogue?output_format=mp3_44100_64', {
          model_id: conf.model,
          language_code: clip.lang,
          inputs: [{ text: spoken(clip), voice_id: voice }],
          apply_text_normalization: 'off', // angka sudah ditulis huruf; mencegah "I" dibaca angka Romawi
          settings: { stability: conf.stability },
        });
        const data = Buffer.from(await res.arrayBuffer());
        if (data.length < 500) throw new Stop(`Audio untuk ${clip.key} kosong.`);
        const file = fileOf(voice, clip);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(`${file}.tmp`, data);
        fs.renameSync(`${file}.tmp`, file);
        console.log(`  ${++done}/${jobs.length}  ${clip.key}${clip.no ? ` varian ${clip.no}` : ''}  "${spoken(clip)}"`);
      } catch (err) { failed ||= err; }
    }
  }));
  writeIndex(conf);
  if (failed) {
    console.log(`\nBerhenti setelah ${done} klip. Yang sudah jadi tetap tersimpan.`);
    throw failed;
  }
}

// Satu file per bahasa berisi semua MP3 berurutan; index.json mencatat posisi tiap klip.
function install(conf, clips) {
  const dir = process.env.KIDSJOY_APP || path.join(HERE, '..', '..', 'assets', 'suara');
  const packs = {};
  const files = {};
  for (const code of ['id', 'en']) {
    const voice = (code === 'en' ? conf.voicesEn : conf.voices)[0];
    const mine = clips.filter((c) => c.lang === code);
    const missing = mine.filter((c) => !fs.existsSync(fileOf(voice, c)));
    if (missing.length) throw new Stop(`${missing.length} klip belum ada, misalnya ${missing[0].key}. Jalankan "buat" dulu.`);
    let at = 0;
    const index = {};
    const data = Buffer.concat(mine.map((c) => {
      const mp3 = fs.readFileSync(fileOf(voice, c));
      index[c.text] = [at, mp3.length];
      at += mp3.length;
      return mp3;
    }));
    const name = `${code}-${crypto.createHash('sha1').update(data).digest('hex').slice(0, 10)}.bin`;
    files[name] = data;
    packs[code] = { file: name, clips: index };
    console.log(`  ${name}  ${mine.length} klip, ${(data.length / 1e6).toFixed(1)} MB`);
  }
  fs.mkdirSync(dir, { recursive: true });
  for (const old of fs.readdirSync(dir)) if (/^(id|en)-[0-9a-f]{10}\.bin$/.test(old) && !files[old]) fs.rmSync(path.join(dir, old));
  for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), data);
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(packs));
  console.log('\nTerpasang. Naikkan VERSION di sw.js sebelum mengunggah.');
}

async function main([command, ...keys]) {
  const clips = ALL;
  if (!['suara', 'cek', 'buat', 'ulang', 'coba', 'pakai', 'pasang'].includes(command)) {
    throw new Stop('Pilih perintah: suara, cek, buat, ulang <nama-klip>, coba, pakai <nama-klip>=<nomor>, atau pasang.');
  }
  const conf = readSettings();
  if (command === 'suara') {
    const { voices } = await (await call(conf, '/v2/voices?page_size=100')).json();
    for (const v of voices) {
      const l = v.labels || {};
      console.log(`${v.voice_id}  ${v.name}  [${[l.gender, l.age, l.accent, l.language].filter(Boolean).join(', ')}]`);
    }
    console.log(`\n${voices.length} suara. Salin ID pilihanmu ke VOICE_ID di:\n  ${SETTINGS}`);
    return;
  }
  if (!conf.voices.length) throw new Stop(`VOICE_ID masih kosong di:\n  ${SETTINGS}\nLihat pilihannya dengan perintah "suara".`);
  if (command === 'pasang') return install(conf, clips);
  if (command === 'pakai') {
    if (!keys.length) throw new Stop('Contoh: pakai id-huruf-r=2');
    const picks = keys.map((k) => {
      const [key, no] = k.split('=');
      const clip = clips.find((c) => c.key === key);
      const variant = clip && variantsOf(clip).find((v) => v.no === Number(no));
      const voice = clip && (clip.lang === 'en' ? conf.voicesEn : conf.voices)[0];
      if (!variant || !fs.existsSync(fileOf(voice, variant))) throw new Stop(`Varian tidak ada: ${k}`);
      return { from: fileOf(voice, variant), to: fileOf(voice, clip), k, ucap: variant.ucap };
    });
    for (const p of picks) {
      fs.copyFileSync(p.from, p.to);
      console.log(`  ${p.k} dipakai ("${p.ucap}")`);
    }
    return;
  }
  let chosen = clips;
  if (command === 'coba') chosen = clips.flatMap(variantsOf);
  if (command === 'ulang') {
    const unknown = keys.filter((k) => !clips.some((c) => c.key === k));
    if (!keys.length || unknown.length) throw new Stop(`Nama klip ${unknown.length ? `tidak dikenal: ${unknown.join(', ')}` : 'belum ditulis'}. Contoh: ulang id-huruf-g`);
    chosen = clips.filter((c) => keys.includes(c.key));
  }
  const jobs = chosen.flatMap((clip) => (clip.lang === 'en' ? conf.voicesEn : conf.voices).map((voice) => ({ voice, clip })))
    .filter(({ voice, clip }) => command === 'ulang' || !fs.existsSync(fileOf(voice, clip)));
  const chars = jobs.reduce((n, j) => n + spoken(j.clip).length, 0);
  console.log(`Model ${conf.model}, ${new Set(jobs.map((j) => j.voice)).size} suara, ${jobs.length} klip akan dibuat, ${chars} karakter.`);
  if (command === 'cek') return;
  await make(conf, jobs);
  console.log('\nSelesai. Dengarkan di tools/suara/dengar.html');
}

main(process.argv.slice(2)).catch((err) => {
  console.error(err instanceof Stop ? `\n${err.message}` : `\nGagal: ${err.message}${err.cause ? ` (${err.cause.code || err.cause.message})` : ''}`);
  process.exitCode = 1;
});
