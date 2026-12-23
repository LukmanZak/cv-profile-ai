import test from 'node:test';
import assert from 'node:assert/strict';
import { muat } from './muat.js';
import { ekstrak, keBulan, samarkan } from '../src/lib/ekstrak.js';

const nama = (l) => l.map((x) => x.nama);

test('CV satu kolom', async () => {
  const cv = ekstrak(await muat('cv-rani-data-analyst'));
  assert.equal(cv.nama.teks, 'Rani Prameswari');
  assert.equal(cv.posisi.teks, 'Junior Data Analyst');
  assert.equal(cv.email.teks, 'rani.prameswari@example.com');
  assert.equal(cv.telepon.teks, '0812-0000-1122');
  assert.deepEqual(cv.pengalaman.map((p) => [p.jabatan, p.perusahaan, p.mulai, p.selesai, p.poin.length]), [
    ['Junior Data Analyst', 'PT Nusantara Ritel Digital', 'Februari 2023', 'Sekarang', 4],
    ['Staf Administrasi Data', 'CV Mitra Pangan Sejahtera', 'Juli 2021', 'Januari 2023', 3],
  ]);
  assert.match(cv.pengalaman[0].poin[0].teks, /^Menganalisis.*14%$/);
  assert.deepEqual(cv.pendidikan.map((p) => [p.gelar, p.institusi, p.tahun]), [['S1 Statistika', 'Universitas Cendekia Bandung', '2021']]);
  assert.deepEqual(nama(cv.keahlian), ['SQL', 'Excel', 'Power BI', 'Python', 'Statistik Deskriptif', 'Google Sheets']);
  assert.equal(cv.sertifikasi.length, 2);
  assert.equal(cv.bahasa.length, 2);
});

test('CV teknis', async () => {
  const cv = ekstrak(await muat('cv-arga-ml-engineer'));
  assert.equal(cv.nama.teks, 'Arga Mahendra');
  assert.deepEqual(cv.pengalaman.map((p) => [p.jabatan, p.perusahaan, p.mulai, p.selesai, p.poin.length]), [
    ['Machine Learning Engineer', 'PT Pasar Kilat Digital', 'April 2023', 'Sekarang', 5],
    ['Data Scientist', 'PT Antar Cepat Nusantara', 'Agustus 2020', 'Maret 2023', 3],
  ]);
  assert.equal(cv.keahlian.length, 10);
  assert.equal(cv.sertifikasi.length, 1);
});

test('CV dua kolom tidak tercampur', async () => {
  const cv = ekstrak(await muat('cv-dimas-hr-generalist'));
  assert.equal(cv.nama.teks, 'Dimas Arya Nugroho');
  assert.equal(cv.posisi.teks, 'HR Generalist');
  assert.deepEqual(cv.pengalaman.map((p) => [p.jabatan, p.perusahaan, p.mulai, p.selesai, p.poin.length]), [
    ['HR Generalist', 'PT Samudra Logistik Utama', 'Mar 2020', 'Present', 5],
    ['Recruitment Officer', 'PT Baja Karya Abadi', 'Jan 2018', 'Feb 2020', 3],
  ]);
  assert.equal(cv.keahlian.length, 7);
  assert.equal(cv.sertifikasi.length, 2);
  assert.deepEqual(cv.pendidikan.map((p) => p.gelar), ['Bachelor of Psychology']);
});

test('CV paragraf, data pribadi tidak ikut', async () => {
  const baris = await muat('cv-sari-customer-service');
  const cv = ekstrak(baris);
  assert.equal(cv.nama.teks, 'Sari Wulandari');
  assert.deepEqual(cv.pengalaman.map((p) => [p.jabatan, p.perusahaan, p.mulai, p.selesai, p.poin.length]), [
    ['Customer Service Senior', 'PT Bank Lentera Rakyat', '2019', 'sekarang', 3],
    ['Staf Layanan Pelanggan', 'Toko Elektronik Cahaya Baru', '2015', '2019', 2],
  ]);
  assert.equal(cv.pendidikan.length, 2);
  assert.equal(cv.disembunyikan.length, 3);
  assert.doesNotMatch(JSON.stringify(cv), /Islam|Menikah|1993/);
  assert.doesNotMatch(JSON.stringify(samarkan(baris)), /Islam|Menikah|1993|0857|@example/);
});

test('setiap sumber menunjuk baris yang ada', async () => {
  for (const f of ['cv-rani-data-analyst', 'cv-dimas-hr-generalist', 'cv-sari-customer-service']) {
    const baris = await muat(f);
    const ids = new Set(baris.map((b) => b.id));
    const cv = ekstrak(baris);
    const src = [...JSON.stringify(cv).matchAll(/"(L\d+)"/g)].map((m) => m[1]);
    assert.ok(src.length > 10 && src.every((s) => ids.has(s)));
    for (const k of cv.keahlian) assert.ok(baris.find((b) => b.id === k.src[0]).text.includes(k.nama));
  }
});

test('teks kosong dan tanggal', () => {
  assert.equal(ekstrak([]).pengalaman.length, 0);
  assert.equal(keBulan('Feb 2020', true) - keBulan('Jan 2020'), 2);
  assert.equal(keBulan(''), null);
});
