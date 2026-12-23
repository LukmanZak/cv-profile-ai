import { JABATAN, JENJANG, KOMPETENSI, syaratJenjang } from './kompetensi.js';
import { TINGKAT } from './tingkat.js';
import { keBulan } from './ekstrak.js';

/** Semua potongan CV yang boleh menjadi bukti. Nama, kontak, dan pendidikan tidak ikut menentukan level. */
export function daftarBukti(cv) {
  const out = [];
  const add = (jenis, teks, src) => teks?.trim() && out.push({ id: `B${out.length + 1}`, jenis, teks: teks.trim(), src: src ?? [] });
  for (const p of cv.pengalaman) {
    add('jabatan', p.jabatan, p.src);
    for (const x of p.poin) add('pengalaman', x.teks, x.src);
  }
  for (const k of cv.keahlian) add('keahlian', k.nama, k.src);
  for (const s of cv.sertifikasi) add('sertifikasi', s.nama, s.src);
  return out;
}

export const HASIL = /\d+\s*%|\bdari\s+\d.*\bmenjadi\b|\bfrom\s+\d.*\bto\b/i;
const PERAN = /\b(memimpin|membimbing|merancang|membangun|led|designed|built|redesign\w*|launched)\b/i;

/** Penilaian berbasis aturan untuk mode mock. */
export function levelMock(bukti) {
  return Object.entries(KOMPETENSI).map(([id, k]) => {
    const kena = bukti.filter((b) => k.pola.test(b.teks));
    const kerja = kena.filter((b) => b.jenis === 'pengalaman');
    const lain = kena.filter((b) => b.jenis !== 'pengalaman');
    const kuat = kerja.map((b) => 2 + (HASIL.test(b.teks) ? 1 : 0) + (PERAN.test(b.teks) ? 1 : 0));
    let level = kuat.length ? Math.max(...kuat) + (kuat.length >= 3 ? 1 : 0) : Math.min(lain.length, 2);
    level = Math.min(level, 5);
    const terukur = kerja.some((b) => HASIL.test(b.teks));
    const alasan = !kena.length ? 'Belum terlihat di CV'
      : !kerja.length ? 'Baru disebut, belum ada contoh kerja'
        : terukur ? 'Ada contoh kerja dengan hasil terukur' : 'Ada contoh kerja, hasilnya belum terukur';
    return { id, level, bukti: [...kerja, ...lain].map((b) => b.id), alasan };
  });
}

export const skorJabatan = (jab, level, jenjang = 1) => {
  const s = Object.entries(syaratJenjang(jab, jenjang));
  // Bobot tiap kompetensi sama dengan level yang disyaratkan.
  const skor = Math.round((100 * s.reduce((n, [id, t]) => n + Math.min(level[id] ?? 0, t), 0)) / s.reduce((n, [, t]) => n + t, 0));
  // Kesiapan untuk jenjang lebih tinggi tidak boleh melebihi jenjang di bawahnya.
  return jenjang ? Math.min(skor, skorJabatan(jab, level, jenjang - 1)) : skor;
};
export const intiCukup = (jab, level, jenjang) => jab.inti.every((id) => (level[id] ?? 0) >= jab.syarat[id][jenjang]);
// Skor tinggi saja tidak cukup: kompetensi inti harus terpenuhi.
export const kesiapan = (skor, inti) => (skor >= 85 && inti ? 'Siap' : skor >= 65 ? 'Hampir siap' : skor >= 40 ? 'Perlu pengembangan' : 'Jalur panjang');

export function linimasa(cv, kini = new Date()) {
  const isi = cv.pengalaman.map((p) => ({ id: p.id, jabatan: p.jabatan, perusahaan: p.perusahaan, a: keBulan(p.mulai, false, kini), z: keBulan(p.selesai || p.mulai, true, kini) }))
    .filter((p) => p.a && p.z > p.a).sort((x, y) => x.a - y.a);
  let bulan = 0;
  let ujung = 0;
  const jeda = [];
  for (const p of isi) {
    if (ujung && p.a - ujung > 3) jeda.push({ a: ujung, z: p.a });
    bulan += Math.max(0, p.z - Math.max(ujung, p.a));
    ujung = Math.max(ujung, p.z);
  }
  return { isi, jeda, tahun: Math.round(bulan / 1.2) / 10 };
}

/** Tangga karier dari Junior sampai Lead, dengan skill yang masih perlu dikuasai di tiap jenjang. */
function tangga(jab, level) {
  return JENJANG.map((j, n) => {
    const skor = skorJabatan(jab, level, n);
    return {
      nama: jab.jenjang[n], jenjang: j.nama, lingkup: j.lingkup, skor, kesiapan: kesiapan(skor, intiCukup(jab, level, n)),
      kompetensi: Object.entries(syaratJenjang(jab, n)).map(([id, target]) => {
        const punya = level[id] ?? 0;
        return {
          id, nama: KOMPETENSI[id].nama, level: punya, target, gap: Math.max(0, target - punya), inti: jab.inti.includes(id),
          baru: n > 0 && !jab.syarat[id][n - 1],
          tahap: TINGKAT[id].slice(punya, target).map((t, i) => ({ level: punya + i + 1, skill: t.skill })),
          perilaku: TINGKAT[id][target - 1].perilaku,
          latihan: KOMPETENSI[id][target >= 4 ? 'panjang' : target === 3 ? 'menengah' : 'pendek'][0],
        };
      }).sort((a, b) => b.inti - a.inti || b.gap - a.gap || b.target - a.target),
    };
  });
}

const kapital = (t) => t[0].toUpperCase() + t.slice(1);

function saranMock(cv, kompetensi, jab, bukti, jenjang) {
  const kurang = kompetensi.filter((k) => k.gap > 0);
  const kuat = kompetensi.filter((k) => k.level >= 3);
  const fokus = kurang.length ? kurang : kompetensi.slice(-2);
  const naik = (k) => TINGKAT[k.id][Math.min(k.level, 4)];
  // Yang sudah mandiri langsung diarahkan ke skill level berikutnya, bukan latihan dasar.
  const item = (k, f) => (f === 'pendek' && k.level >= 3 ? { judul: `Dalami ${naik(k).skill[0]}`, kompetensi: k.nama, ukuran: naik(k).perilaku } : { judul: KOMPETENSI[k.id][f][0], kompetensi: k.nama, ukuran: kapital(KOMPETENSI[k.id][f][1]) });
  const punya = bukti.map((b) => b.teks).join('\n');
  const arah = [...kuat, ...fokus].filter((k, i, l) => l.findIndex((x) => x.id === k.id) === i);
  // Tiap potensi memakai bukti yang berbeda agar tidak berulang.
  const dipakai = new Set();
  const potensi = kuat.slice(0, 3).map((k) => {
    const b = k.bukti.find((x) => !dipakai.has(x.teks)) ?? k.bukti[0];
    dipakai.add(b.teks);
    return { judul: KOMPETENSI[k.id].potensi, alasan: b.teks };
  });
  return {
    rencana: {
      pendek: fokus.slice(0, 3).map((k) => item(k, 'pendek')),
      menengah: fokus.slice(0, 3).map((k) => item(k, 'menengah')),
      panjang: [...arah.slice(0, 2).map((k) => item(k, 'panjang')), jab.jenjang[jenjang + 1]
        ? { judul: `Ambil peran ${jab.jenjang[jenjang + 1]}`, kompetensi: 'Karier', ukuran: `Siap penuh sebagai ${jab.jenjang[jenjang]}` }
        : { judul: 'Siapkan penerus untuk peran ini', kompetensi: 'Karier', ukuran: 'Satu penerus siap' }],
    },
    skill: fokus.flatMap((k) => (k.level >= 3 ? naik(k).skill.map((n) => [n, naik(k).perilaku]) : KOMPETENSI[k.id].skill).filter(([, , cek]) => !cek?.test(punya))
      .map(([nama, cara]) => ({ nama, cara, kompetensi: k.nama, prioritas: k.gap >= 2 ? 'Tinggi' : 'Sedang' }))).slice(0, 12),
    potensi,
    pertanyaan: [
      ...kurang.filter((k) => !k.level).map((k) => `Pernah menerapkan ${k.nama}? Minta satu contoh nyata.`),
      ...kurang.filter((k) => k.level && !k.alasan.endsWith('dengan hasil terukur')).map((k) => `Apa hasil terukur dari ${k.nama}?`),
      ...linimasa(cv).jeda.map(() => 'Apa kegiatan selama jeda karier?'),
    ].slice(0, 4),
  };
}

const teks = (s, maks = 200) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, maks);
const arr = (x) => (Array.isArray(x) ? x : []);

// AI kadang menulis id kompetensi, bukan namanya.
const namaKomp = (s) => KOMPETENSI[teks(s)]?.nama ?? teks(s, 60);

/** Rakit hasil akhir. Skor selalu dihitung di sini, bukan oleh AI. */
export function rakit(cv, jabatanId, ai = null, jenjang = 1) {
  const jab = JABATAN.find((j) => j.id === jabatanId);
  if (!jab || !JENJANG[jenjang]) throw new Error('Jabatan tidak dikenal.');
  const bukti = daftarBukti(cv);
  const peta = new Map(bukti.map((b) => [b.id, b]));
  const mentah = ai ? arr(ai.kompetensi) : levelMock(bukti);
  const semua = Object.keys(KOMPETENSI).map((id) => {
    const x = mentah.find((m) => m?.id === id);
    const b = [...new Set(arr(x?.bukti))].map((i) => peta.get(i)).filter(Boolean);
    // Batas level mengikuti kekuatan bukti: tidak ada 0, hanya disebut 2, contoh kerja 3, hasil terukur atau memimpin 5.
    const kerja = b.filter((y) => y.jenis === 'pengalaman');
    const batas = !b.length ? 0 : !kerja.length ? 2 : kerja.some((y) => HASIL.test(y.teks) || PERAN.test(y.teks)) ? 5 : 3;
    const level = Math.max(0, Math.min(batas, Math.round(Number(x?.level)) || 0));
    return { id, nama: KOMPETENSI[id].nama, level, bukti: b, alasan: level ? teks(x.alasan) : 'Belum terlihat di CV' };
  });
  const level = Object.fromEntries(semua.map((k) => [k.id, k.level]));
  const kompetensi = Object.entries(syaratJenjang(jab, jenjang)).map(([id, target]) => {
    const k = semua.find((x) => x.id === id);
    const berikut = Math.min(k.level + 1, 5);
    return { ...k, target, gap: Math.max(0, target - k.level), inti: jab.inti.includes(id), berikut: { level: berikut, perilaku: TINGKAT[id][berikut - 1].perilaku } };
  }).sort((a, b) => (b.gap > 0 && b.inti) - (a.gap > 0 && a.inti) || b.gap - a.gap || b.target - a.target);

  const mock = saranMock(cv, kompetensi, jab, bukti, jenjang);
  const rencana = (l) => arr(l).map((r) => ({ judul: teks(r?.judul), kompetensi: namaKomp(r?.kompetensi), ukuran: teks(r?.ukuran) })).filter((r) => r.judul).slice(0, 4);
  const saran = !ai ? mock : {
    rencana: { pendek: rencana(ai.rencana?.pendek), menengah: rencana(ai.rencana?.menengah), panjang: rencana(ai.rencana?.panjang) },
    skill: arr(ai.skill).map((s) => ({ nama: teks(s?.nama), cara: teks(s?.cara), kompetensi: namaKomp(s?.kompetensi), prioritas: s?.prioritas === 'Tinggi' ? 'Tinggi' : 'Sedang' })).filter((s) => s.nama).slice(0, 12),
    potensi: arr(ai.potensi).map((p) => ({ judul: teks(p?.judul, 80), alasan: teks(p?.alasan) })).filter((p) => p.judul).slice(0, 4),
    pertanyaan: arr(ai.pertanyaan).map((p) => teks(p)).filter(Boolean).slice(0, 5),
  };
  const skor = skorJabatan(jab, level, jenjang);
  return {
    mode: ai ? 'ai' : 'mock', jabatan: { id: jab.id, nama: jab.jenjang[jenjang], jenjang }, skor, kesiapan: kesiapan(skor, intiCukup(jab, level, jenjang)), kompetensi,
    jalur: tangga(jab, level),
    lainnya: JABATAN.filter((j) => j.id !== jab.id).map((j) => ({ id: j.id, nama: j.jenjang[jenjang], skor: skorJabatan(j, level, jenjang) })).sort((a, b) => b.skor - a.skor).slice(0, 4),
    luar: semua.filter((k) => k.level > 0 && !kompetensi.some((x) => x.id === k.id)).sort((a, b) => b.level - a.level).slice(0, 4),
    linimasa: linimasa(cv), ...saran,
  };
}
