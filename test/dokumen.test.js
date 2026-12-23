import test from 'node:test';
import assert from 'node:assert/strict';
import { KOSONG, TAHAP, bacaCatatan, berubah, hapusDokumen, kemajuan, kembalikan, susun, ubahDokumen } from '../src/lib/dokumen.js';

test('id dokumen unik di semua tahap', () => {
  const id = TAHAP.flatMap((t) => t.kelompok.flatMap((k) => k.isi.map((d) => d.id)));
  assert.equal(new Set(id).size, id.length);
});

test('kemajuan menghitung dokumen utama dan tambahan pada tahapnya saja', () => {
  const [melamar, diterima] = TAHAP;
  assert.deepEqual(kemajuan(melamar, KOSONG), { siap: 0, total: 5 });
  const data = { ...KOSONG, siap: ['cv', 'ktp', 'skck', 'x1'], tambahan: [{ id: 'x1', nama: 'SIM C', tahap: 'melamar' }] };
  assert.deepEqual(kemajuan(melamar, data), { siap: 3, total: 6 });
  assert.deepEqual(kemajuan(diterima, data), { siap: 0, total: 4 });
});

test('simpanan kosong atau rusak tidak membuat error', () => {
  for (const t of [null, '', '{', 'null', '5', '[]']) assert.deepEqual(bacaCatatan(t), KOSONG);
  assert.deepEqual(
    bacaCatatan('{"siap":["cv","cv",3],"tambahan":[null,{"id":"a","nama":"SIM","tahap":"melamar"},{"id":"b","nama":"X","tahap":"?"}],"catatan":7}'),
    { ...KOSONG, siap: ['cv'], tambahan: [{ id: 'a', nama: 'SIM', tahap: 'melamar' }] },
  );
  assert.deepEqual(bacaCatatan('{"ubah":{"ktp":{"nama":"e-KTP","info":3},"cv":{"nama":""},"foto":null},"hilang":["kk",1]}'),
    { ...KOSONG, ubah: { ktp: { nama: 'e-KTP', info: '' } }, hilang: ['kk'] });
});

test('dokumen bawaan bisa diubah, dihapus, dan dikembalikan', () => {
  const [melamar, diterima] = TAHAP;
  let d = { ...KOSONG, siap: ['cv', 'foto'], tambahan: [{ id: 'x1', nama: 'SIM', tahap: 'melamar' }] };
  d = ubahDokumen(d, 'ijazah', { nama: 'Ijazah S1', info: '' });
  d = ubahDokumen(d, 'x1', { nama: 'SIM C', info: 'Aktif' });
  d = hapusDokumen(d, 'foto');
  d = hapusDokumen(d, 'npwp');
  const isi = susun(melamar, d).flatMap((k) => k.isi);
  assert.equal(isi.find((x) => x.id === 'ijazah').nama, 'Ijazah S1');
  assert.equal(isi.find((x) => x.id === 'ijazah').info, '');
  assert.equal(isi.find((x) => x.id === 'x1').nama, 'SIM C');
  assert.deepEqual(kemajuan(melamar, d), { siap: 1, total: 5 });
  const awal = kembalikan(melamar, d);
  assert.equal(berubah(melamar, awal), false);
  assert.equal(berubah(diterima, awal), true);
  assert.equal(awal.tambahan[0].nama, 'SIM C');
  assert.deepEqual(hapusDokumen(d, 'x1').tambahan, []);
});
