import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { muat } from './muat.js';
import { ekstrak } from '../src/lib/ekstrak.js';
import { BIDANG, JABATAN, JENJANG, KOMPETENSI } from '../src/lib/kompetensi.js';
import { TINGKAT } from '../src/lib/tingkat.js';
import { daftarBukti, linimasa, rakit } from '../src/lib/nilai.js';
import { rakitPekerjaan, teratas } from '../src/lib/pekerjaan.js';
import { ekstrakAi, pekerjaanAi, gemini, lupakanIstirahat, nilaiAi, AiError } from '../server/ai.js';
import { buatApi } from '../server/api.js';

const cv = {};
test.before(async () => {
  cv.data = ekstrak(await muat('cv-rani-data-analyst'));
  cv.ml = ekstrak(await muat('cv-arga-ml-engineer'));
  cv.hr = ekstrak(await muat('cv-dimas-hr-generalist'));
  cv.cs = ekstrak(await muat('cv-sari-customer-service'));
});

test('tiap CV paling cocok dengan bidangnya', () => {
  for (const id of ['data', 'ml', 'hr', 'cs']) {
    const skor = JABATAN.map((j) => [j.id, rakit(cv[id], j.id).skor]).sort((a, b) => b[1] - a[1]);
    console.log(id, JSON.stringify(skor), JSON.stringify(rakit(cv[id], id).kompetensi.map((k) => [k.nama, k.level, k.target])));
    assert.equal(skor[0][0], id);
    assert.ok(skor[0][1] < 100);
  }
});

test('hasil lengkap untuk semua kombinasi', () => {
  for (const c of Object.values(cv)) for (const j of JABATAN) for (const n of JENJANG.keys()) {
    const h = rakit(c, j.id, null, n);
    for (const f of ['pendek', 'menengah', 'panjang']) assert.ok(h.rencana[f].length);
    assert.ok(h.skill.length);
    for (const k of h.kompetensi) assert.equal(k.level > 0, k.bukti.length > 0);
  }
});

test('nama, kontak, dan pendidikan tidak memengaruhi skor', () => {
  const lain = { ...cv.cs, nama: { teks: 'Orang Lain', src: [] }, pendidikan: [], telepon: { teks: '', src: [] } };
  assert.equal(rakit(lain, 'cs').skor, rakit(cv.cs, 'cs').skor);
  assert.doesNotMatch(JSON.stringify(daftarBukti(cv.cs)), /Wulandari|SMA|@/);
});

test('setiap jabatan memakai kompetensi yang ada', () => {
  for (const j of JABATAN) {
    assert.ok(BIDANG[j.bidang]);
    assert.equal(j.jenjang.length, JENJANG.length);
    for (const id of j.inti) assert.ok(j.syarat[id], `${j.id}: inti ${id}`);
    for (const [id, l] of Object.entries(j.syarat)) {
      assert.ok(KOMPETENSI[id] && l.length === 4 && l.every((x) => x >= 0 && x <= 5), `${j.id}: ${id}`);
      assert.deepEqual(l, [...l].sort((a, b) => a - b), `${j.id}: ${id} harus naik`);
    }
  }
  for (const id of Object.keys(KOMPETENSI)) assert.ok(TINGKAT[id]?.length === 5 && TINGKAT[id].every((t) => t.perilaku && t.skill.length), id);
});

test('status Siap menuntut kompetensi inti', () => {
  const b = daftarBukti(cv.ml).find((x) => x.jenis === 'pengalaman' && /11%/.test(x.teks)).id;
  const ai = (llm) => ({ kompetensi: Object.keys(KOMPETENSI).map((id) => ({ id, level: id === 'llm' ? llm : 5, bukti: [b] })) });
  const kurang = rakit(cv.ml, 'ai', ai(2));
  assert.ok(kurang.skor >= 85);
  assert.equal(kurang.kesiapan, 'Hampir siap');
  assert.equal(kurang.kompetensi[0].id, 'llm');
  assert.equal(rakit(cv.ml, 'ai', ai(3)).kesiapan, 'Siap');
});

test('tangga karier: makin tinggi makin sulit, skill hanya untuk yang kurang', () => {
  for (const c of Object.values(cv)) for (const j of JABATAN) {
    const { jalur } = rakit(c, j.id);
    assert.deepEqual(jalur.map((x) => x.skor), jalur.map((x) => x.skor).sort((a, b) => b - a), j.id);
    for (const x of jalur) for (const k of x.kompetensi) assert.equal(k.tahap.length > 0, k.gap > 0);
  }
  const senior = rakit(cv.ml, 'ai').jalur[2];
  assert.ok(senior.kompetensi.find((k) => k.id === 'pimpin').baru);
});

test('CV kosong tetap menghasilkan rencana', () => {
  const h = rakit(ekstrak([]), 'data');
  assert.equal(h.skor, 0);
  assert.ok(h.rencana.pendek.length);
});

test('masa kerja tumpang tindih tidak dihitung dua kali', () => {
  const p = (mulai, selesai) => ({ jabatan: 'x', perusahaan: '', mulai, selesai, poin: [] });
  const l = linimasa({ pengalaman: [p('Jan 2018', 'Des 2019'), p('Jan 2019', 'Des 2019'), p('Jan 2021', 'Des 2021')] });
  assert.equal(l.tahun, 3);
  assert.equal(l.jeda.length, 1);
});

const palsu = (json, status = 200) => async (url, o) => {
  palsu.kirim = JSON.parse(o.body).contents[0].parts[0].text;
  return new Response(JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] } : { error: { message: 'x' } }), { status });
};
const cfg = { apiKey: 'uji', models: ['m'] };

test('AI: level tanpa bukti nyata ditolak, skor dihitung sendiri', async () => {
  const { data: ai } = await nilaiAi(cfg, cv.data, 'data', 1, palsu({
    skor: 100, kompetensi: [{ id: 'sql', level: 5, bukti: ['B999'], alasan: 'x' }, { id: 'visual', level: 9, bukti: ['B4'], alasan: 'y' }], rencana: { pendek: [{ judul: 'a', kompetensi: 'visual' }] },
  }));
  const h = rakit(cv.data, 'data', ai);
  assert.equal(h.kompetensi.find((k) => k.id === 'sql').level, 0);
  assert.equal(h.kompetensi.find((k) => k.id === 'visual').level, 5);
  assert.equal(h.skor, 18); // 3 dari 17
  assert.equal(h.rencana.pendek[0].kompetensi, 'Visualisasi Data');
  assert.deepEqual(h.rencana.panjang, []);
  assert.doesNotMatch(palsu.kirim, /Rani|@example/);
});

test('rekomendasi pekerjaan: relevan, bukan posisi sekarang, tiap persen punya bukti', () => {
  const harap = { data: 'Business Intelligence Analyst', ml: 'AI Engineer', hr: 'Recruiter', cs: 'Supervisor Layanan' };
  for (const [id, nama] of Object.entries(harap)) {
    const { pekerjaan } = rakitPekerjaan(cv[id]);
    const atas = teratas(pekerjaan, 'semua');
    console.log(id, atas.map((k) => `${k.nama} ${k.persen.semua}`).join(', '));
    assert.equal(atas.length, 8);
    assert.ok(atas.slice(0, 3).some((k) => k.nama === nama), id);
    for (const k of pekerjaan) {
      assert.equal(k.syarat.length, 10);
      assert.ok(k.alasan);
      for (const s of k.syarat) assert.equal(s.nilai > 0, s.bukti.length > 0);
    }
  }
  assert.ok(teratas(rakitPekerjaan(cv.cs).pekerjaan, 'semua', 20).some((k) => k.nama === 'Staf Administrasi'));
  assert.ok(!rakitPekerjaan(cv.cs).pekerjaan.some((k) => k.nama === 'Customer Service'));
  assert.deepEqual(rakitPekerjaan(ekstrak([])).pekerjaan, []);
});

test('AI: persen pekerjaan dihitung dari bukti yang sah', async () => {
  const b = daftarBukti(cv.cs);
  const ahli = b.find((x) => x.jenis === 'keahlian').id;
  const { data } = await pekerjaanAi(cfg, cv.cs, palsu({ pekerjaan: [
    { nama: 'Admin', rumpun: 'x', alasan: 'y', persen: 99, skill: [{ nama: 'a', bukti: [ahli] }], pengalaman: [{ nama: 'b', bukti: [ahli, 'B999'] }] },
    { nama: 'Customer Service', skill: [{ nama: 'a', bukti: [ahli] }] },
  ] }));
  const h = rakitPekerjaan(cv.cs, data);
  assert.deepEqual(h.pekerjaan.map((k) => [k.nama, k.persen]), [['Admin', { semua: 30, skill: 60, pengalaman: 0 }]]);
  assert.doesNotMatch(palsu.kirim, /Wulandari|@example/);
});

test('AI: level dibatasi oleh kekuatan bukti', () => {
  const b = daftarBukti(cv.ml);
  const uji = (id) => rakit(cv.ml, 'ai', { kompetensi: [{ id: 'llm', level: 5, bukti: id ? [id] : [] }] }).kompetensi.find((k) => k.id === 'llm').level;
  assert.equal(uji(b.find((x) => x.jenis === 'keahlian').id), 2);
  assert.equal(uji(b.find((x) => /A\/B/.test(x.teks)).id), 3);
  assert.equal(uji(b.find((x) => /11%/.test(x.teks)).id), 5);
  assert.equal(uji(), 0);
});

test('AI: ekstraksi menyaring sumber palsu dan tidak mengirim data pribadi', async () => {
  const h = await ekstrakAi(cfg, await muat('cv-sari-customer-service'), palsu({ nama: { teks: 'Sari', src: ['L1', 'L999'] }, keahlian: [{ nama: 'Excel', src: null }] }));
  assert.deepEqual(h.nama.src, ['L1']);
  assert.equal(h.email.teks, 'sari.wulandari@example.com');
  assert.deepEqual(h.pengalaman, []);
  assert.doesNotMatch(palsu.kirim, /Islam|Menikah|1993|0857|@example/);
  await assert.rejects(ekstrakAi(cfg, [], palsu({}, 429)), AiError);
});

test('AI: pindah ke model cadangan, berhenti jika key salah', async () => {
  const cfgBanyak = { apiKey: 'uji', models: ['a', 'b', 'c'] };
  const jalankan = async (status, pesan = 'x') => {
    const dicoba = [];
    const hasil = await gemini(cfgBanyak, 'p', {}, async (url) => {
      const m = url.match(/models\/(.+):/)[1];
      dicoba.push(m);
      const s = status[m] ?? 200;
      return s === 200 ? Response.json({ candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] }) : Response.json({ error: { message: pesan } }, { status: s });
    }).catch((e) => e);
    return { dicoba, hasil };
  };
  lupakanIstirahat();
  let r = await jalankan({ a: 429, b: 503 });
  assert.deepEqual([r.dicoba, r.hasil.model], [['a', 'b', 'c'], 'c']);
  r = await jalankan({});
  assert.deepEqual(r.dicoba, ['c']); // a kena limit dan b sibuk, keduanya istirahat
  lupakanIstirahat();
  r = await jalankan({ a: 400 }, 'API key not valid');
  assert.deepEqual(r.dicoba, ['a']);
  assert.match(r.hasil.message, /API key/);
  r = await jalankan({ a: 429, b: 429, c: 429 });
  assert.match(r.hasil.message, /Semua model/);
  r = await jalankan({});
  assert.equal(r.hasil.model, 'a'); // semua istirahat: tetap dicoba
  lupakanIstirahat();
});

test('API: mode mock, validasi, dan jenis konten', async () => {
  const api = buatApi({});
  const srv = createServer((q, s) => api(q, s, () => s.end())).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const u = `http://127.0.0.1:${srv.address().port}/api/`;
  const post = (p, b, t = 'application/json') => fetch(u + p, { method: 'POST', headers: { 'Content-Type': t }, body: JSON.stringify(b) });
  try {
    assert.deepEqual(await (await fetch(`${u}status`)).json(), { mode: 'mock' });
    assert.equal((await (await post('nilai', { cv: cv.hr, jabatan: 'hr' })).json()).mode, 'mock');
    assert.equal((await post('nilai', { cv: {}, jabatan: 'hr' })).status, 400);
    assert.equal((await post('nilai', { cv: cv.hr, jabatan: 'zzz' })).status, 400);
    assert.equal((await post('nilai', { cv: cv.hr, jabatan: 'hr', jenjang: 9 })).status, 400);
    assert.equal((await (await post('pekerjaan', { cv: cv.cs })).json()).mode, 'mock');
    assert.equal((await post('pekerjaan', {})).status, 400);
    assert.equal((await post('ekstrak', { baris: [] })).status, 400);
    assert.equal((await post('ekstrak', {}, 'text/plain')).status, 415);
  } finally { srv.close(); }
});
