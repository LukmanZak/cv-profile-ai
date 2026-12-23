// Uji manual ke Gemini dengan CV dummy: node test/uji-langsung.mjs
import { loadEnv } from 'vite';
import { muat } from './muat.js';
import { CADANGAN, ekstrakAi, gemini, nilaiAi } from '../server/ai.js';
import { rakit } from '../src/lib/nilai.js';

const env = loadEnv('development', new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), '');
const apiKey = env.GEMINI_API_KEY;
const utama = env.GEMINI_MODEL || 'gemini-3.8-flash';
const skema = { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] };

const satu = Promise.all([utama, ...CADANGAN].map(async (m) => {
  const t = Date.now();
  const r = await gemini({ apiKey, models: [m] }, 'Balas {"ok": true}', skema).then((x) => JSON.stringify(x.data), (e) => `GAGAL ${e.message}`);
  return `${m}: ${r} (${Date.now() - t} ms)`;
}));
console.log((await satu).join('\n'));

const cfg = { apiKey, models: [utama, ...CADANGAN] };
let t = Date.now();
const cv = await ekstrakAi(cfg, await muat('cv-arga-ml-engineer'));
console.log('\nekstrak', cv.model, Date.now() - t, 'ms');
console.log(JSON.stringify({ nama: cv.nama, posisi: cv.posisi, kerja: cv.pengalaman.map((p) => [p.jabatan, p.perusahaan, p.mulai, p.selesai, p.src, p.poin.length, p.poin[0]?.src]), didik: cv.pendidikan.length, ahli: cv.keahlian.map((k) => k.nama), sert: cv.sertifikasi.length }));
t = Date.now();
const { data, model } = await nilaiAi(cfg, cv, 'ai', 1);
console.log('\nnilai', model, Date.now() - t, 'ms');
const h = rakit(cv, 'ai', data);
console.log(h.skor, h.kesiapan, h.jalur.map((j) => j.skor).join('/'), h.kompetensi.map((k) => `${k.nama} ${k.level}/${k.target} (${k.bukti.length})`).join('; '));
console.log(JSON.stringify({ rencana: h.rencana, skill: h.skill.slice(0, 3), potensi: h.potensi, tanya: h.pertanyaan }, null, 1));
