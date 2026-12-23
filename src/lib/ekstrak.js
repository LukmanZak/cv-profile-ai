/** Ekstraksi berbasis aturan. Dipakai saat mode mock, dan untuk kontak di semua mode. */
const BAGIAN = {
  ringkasan: /^(ringkasan|profil|profile|summary|tentang saya|about me|professional summary|objective)$/,
  pengalaman: /^(pengalaman( kerja)?|riwayat (kerja|pekerjaan)|(work |professional )?experience|employment( history)?)$/,
  pendidikan: /^(pendidikan|riwayat pendidikan|education|sekolah)$/,
  keahlian: /^(keahlian|kemampuan|keterampilan|skills?|technical skills|bisa pakai|tools)$/,
  sertifikasi: /^(sertifikasi|sertifikat|certifications?|pelatihan|training|pelatihan yang pernah diikuti)$/,
  bahasa: /^(bahasa|languages?)$/,
  kontak: /^(kontak|contact)$/,
};
const BLN = '(?:jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*\\.?\\s+';
const TITIK = `(?:${BLN})?(?:19|20)\\d{2}`;
const RENTANG = new RegExp(`(?:tahun\\s+)?(${TITIK})\\s*(?:-|–|—|s/d|sampai|hingga|to)\\s*(${TITIK}|sekarang|saat ini|present|now|current)`, 'i');
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const TELP = /(?:\+?62|\b0)[\s-]?8\d{1,2}(?:[\s-]?\d{3,4}){2,3}/;
const PRIBADI = /^(tempat|tanggal lahir|tgl|agama|status|jenis kelamin|kewarganegaraan|nik|umur|usia|tinggi|berat|religion|gender|date of birth|marital|age)\b[^:]{0,24}:/i;
const PELURU = /^[•▪●*]\s*|^[-–]\s+/;
const INSTITUSI = /\b(universitas|university|institut|institute|politeknik|polytechnic|akademi|academy|sekolah|college|sma|smk|stie|stmik)\b/i;
const GELAR = /\b(s1|s2|s3|d3|d4|sarjana|magister|diploma|bachelor|master|doctor|sma|smk)\b/i;

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const rapi = (s) => s.replace(/\s+/g, ' ').replace(/^[\s,|:;–-]+|[\s,|;–-]+$/g, '').trim();
const besar = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase()) : s);

export const isPribadi = (t) => PRIBADI.test(t);

export function kontak(baris) {
  const cari = (re) => {
    const b = baris.find((x) => re.test(x.text));
    return b ? { teks: b.text.match(re)[0], src: [b.id] } : { teks: '', src: [] };
  };
  return { email: cari(EMAIL), telepon: cari(TELP) };
}

/** Sembunyikan kontak dan data pribadi sebelum teks dikirim ke AI. */
export const samarkan = (baris) => baris.filter((b) => !isPribadi(b.text)).map((b) => ({
  id: b.id,
  text: b.text.replace(new RegExp(EMAIL, 'g'), '[email]').replace(new RegExp(TELP, 'g'), '[telepon]').replace(/\b\d{16}\b/g, '[nomor]'),
}));

function pecah(baris) {
  const out = { kepala: [] };
  let kini = 'kepala';
  for (const b of baris) {
    const n = norm(b.text);
    const hit = Object.keys(BAGIAN).find((k) => BAGIAN[k].test(n));
    if (hit) { kini = hit; out[kini] ??= []; } else out[kini].push(b);
  }
  return out;
}

const pisahJabatan = (t) => {
  const m = t.match(/^(.+?)(?:\s*,\s*|\s+[-–|@]\s+|\s+(?:di|at)\s+)(.+)$/);
  return m ? [rapi(m[1]), rapi(m[2])] : [rapi(t), ''];
};

function pengalamanBerpoin(baris) {
  const out = [];
  let e = null;
  let adaPoin = false;
  let xPoin = 0;
  const baru = () => { e = { jabatan: '', perusahaan: '', mulai: '', selesai: '', poin: [], src: [] }; out.push(e); adaPoin = false; };
  for (const b of baris) {
    if (PELURU.test(b.text)) {
      if (!e) baru();
      e.poin.push({ teks: rapi(b.text.replace(PELURU, '')), src: [b.id] });
      adaPoin = true;
      xPoin = b.x;
      continue;
    }
    const akhir = e?.poin.at(-1);
    if (adaPoin && akhir && b.x >= xPoin - 1 && !RENTANG.test(b.text)) {
      akhir.teks = `${akhir.teks} ${rapi(b.text)}`;
      akhir.src.push(b.id);
      continue;
    }
    if (!e || adaPoin) baru();
    e.src.push(b.id);
    const m = b.text.match(RENTANG);
    if (m) { e.mulai = m[1]; e.selesai = m[2]; }
    const teks = rapi(b.text.replace(RENTANG, '').replace(/\(\s*\)/, ''));
    if (!teks) continue;
    if (!e.jabatan) [e.jabatan, e.perusahaan] = pisahJabatan(teks);
    else if (!e.perusahaan) e.perusahaan = teks;
  }
  return out;
}

/** Riwayat kerja dalam paragraf: "Tahun 2019 - sekarang saya bekerja sebagai X di Y. ..." */
function pengalamanParagraf(baris) {
  let teks = '';
  const peta = baris.map((b) => { const a = teks.length; teks += `${b.text} `; return { a, z: teks.length, id: b.id }; });
  const out = [];
  let e = null;
  for (const m of teks.matchAll(/.+?(?:[.!?](?=\s+[A-Z]|\s*$)|$)/g)) {
    const kalimat = m[0].trim();
    if (!kalimat) continue;
    const a = m.index;
    const z = a + m[0].length;
    const src = peta.filter((p) => p.a < z - 1 && p.z > a + 1).map((p) => p.id);
    const kerja = kalimat.match(/sebagai\s+(.+?)\s+di\s+(.+?)[.,]?$/i);
    const waktu = kalimat.match(RENTANG);
    if (kerja || waktu) {
      e = { jabatan: rapi(kerja?.[1] ?? kalimat.replace(RENTANG, '')), perusahaan: rapi(kerja?.[2] ?? ''), mulai: waktu?.[1] ?? '', selesai: waktu?.[2] ?? '', poin: [], src };
      out.push(e);
    } else if (e) e.poin.push({ teks: rapi(kalimat.replace(/\.$/, '')), src });
  }
  return out;
}

function pendidikan(baris) {
  const out = [];
  let e = null;
  for (const b of baris) {
    const teks = rapi(b.text.replace(PELURU, ''));
    const tahun = teks.match(/(?:19|20)\d{2}/g)?.at(-1) ?? '';
    const inti = rapi(teks.replace(RENTANG, '').replace(/\b(lulus|graduated)\b/i, '').replace(/\b(?:19|20)\d{2}\b/g, ''));
    const adaInst = INSTITUSI.test(inti);
    const adaGelar = GELAR.test(inti);
    let gelar = '';
    let institusi = '';
    if (adaInst && adaGelar && inti.includes(',')) {
      const i = inti.indexOf(',');
      gelar = rapi(inti.slice(0, i));
      institusi = rapi(inti.slice(i + 1));
    } else if (adaInst) institusi = inti; else gelar = inti;
    if (!e || (gelar && e.gelar) || (institusi && e.institusi)) {
      if (!inti && e) { e.tahun ||= tahun; e.src.push(b.id); continue; }
      e = { gelar: '', institusi: '', tahun: '', src: [] };
      out.push(e);
    }
    e.gelar ||= gelar;
    e.institusi ||= institusi;
    e.tahun ||= tahun;
    e.src.push(b.id);
  }
  return out;
}

const daftar = (baris) => baris.flatMap((b) =>
  b.text.replace(PELURU, '').replace(/^[^:,]{2,30}:\s*/, '').split(/[,;•|]/).map(rapi).filter(Boolean).map((nama) => ({ nama, src: [b.id] })));

export function beriId(cv) {
  let n = 0;
  const id = (o) => ({ id: `i${++n}`, ...o });
  return {
    ...cv,
    pengalaman: cv.pengalaman.map((p) => id({ ...p, poin: p.poin.map(id) })),
    pendidikan: cv.pendidikan.map(id), keahlian: cv.keahlian.map(id), sertifikasi: cv.sertifikasi.map(id), bahasa: cv.bahasa.map(id),
  };
}

export function ekstrak(baris) {
  const bersih = baris.filter((b) => !isPribadi(b.text));
  const s = pecah(bersih);
  const k = kontak(baris);
  const kepala = s.kepala.filter((b) => !EMAIL.test(b.text) && !TELP.test(b.text));
  const nama = kepala.reduce((a, b) => (!a || b.size > a.size ? b : a), null);
  const posisi = nama && kepala[kepala.indexOf(nama) + 1];
  const kerja = s.pengalaman ?? [];
  return beriId({
    nama: { teks: nama ? besar(nama.text) : '', src: nama ? [nama.id] : [] },
    posisi: { teks: posisi?.text ?? '', src: posisi ? [posisi.id] : [] },
    email: k.email,
    telepon: k.telepon,
    ringkasan: { teks: (s.ringkasan ?? []).map((b) => b.text).join(' '), src: (s.ringkasan ?? []).map((b) => b.id) },
    pengalaman: kerja.some((b) => PELURU.test(b.text)) ? pengalamanBerpoin(kerja) : pengalamanParagraf(kerja),
    pendidikan: pendidikan(s.pendidikan ?? []),
    keahlian: daftar(s.keahlian ?? []),
    sertifikasi: (s.sertifikasi ?? []).map((b) => ({ nama: rapi(b.text.replace(PELURU, '')), src: [b.id] })),
    bahasa: daftar(s.bahasa ?? []),
    disembunyikan: baris.filter((b) => isPribadi(b.text)).map((b) => b.id),
  });
}

const BULAN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
const ALIAS = { may: 'mei', aug: 'agu', oct: 'okt', dec: 'des' };
/** Ubah "Mar 2020" menjadi hitungan bulan. Tanpa bulan: awal atau akhir tahun. */
export function keBulan(s, akhir = false, kini = new Date()) {
  if (/sekarang|saat ini|present|now|current/i.test(s ?? '')) return kini.getFullYear() * 12 + kini.getMonth() + 1;
  const th = String(s ?? '').match(/(?:19|20)\d{2}/)?.[0];
  if (!th) return null;
  const p = String(s).toLowerCase().match(/[a-z]{3}/)?.[0];
  const i = BULAN.indexOf(ALIAS[p] ?? p);
  return Number(th) * 12 + (i < 0 ? 0 : i + (akhir ? 1 : 0));
}
