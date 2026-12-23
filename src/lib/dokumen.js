// Checklist dokumen kerja. Disusun dari panduan umum, bukan daftar resmi: syarat tiap perusahaan bisa berbeda.
// `hitung` = kelompok yang ikut dihitung dalam kemajuan.
export const TAHAP = [
  {
    id: 'melamar', nama: 'Melamar',
    kelompok: [
      { nama: 'Utama', hitung: true, isi: [
        { id: 'cv', nama: 'CV terbaru' },
        { id: 'surat-lamaran', nama: 'Surat lamaran', info: 'Sesuaikan dengan posisinya' },
        { id: 'ktp', nama: 'KTP' },
        { id: 'ijazah', nama: 'Ijazah dan transkrip', info: 'Ijazah belum terbit? Pakai SKL' },
        { id: 'foto', nama: 'Pas foto terbaru' },
      ] },
      { nama: 'Jika diminta', isi: [
        { id: 'portofolio', nama: 'Portofolio' },
        { id: 'sertifikat', nama: 'Sertifikat' },
        { id: 'paklaring', nama: 'Paklaring', info: 'Dari perusahaan sebelumnya' },
        { id: 'skck', nama: 'SKCK', info: 'Berlaku 6 bulan' },
        { id: 'sehat', nama: 'Surat keterangan sehat' },
        { id: 'ak1', nama: 'Kartu kuning (AK1)', info: 'Dari Disnaker' },
        { id: 'kk', nama: 'Kartu Keluarga' },
      ] },
    ],
  },
  {
    id: 'diterima', nama: 'Diterima kerja',
    kelompok: [
      { nama: 'Utama', hitung: true, isi: [
        { id: 'ktp-kk', nama: 'KTP dan Kartu Keluarga' },
        { id: 'npwp', nama: 'NPWP atau NIK pajak' },
        { id: 'rekening', nama: 'Rekening bank', info: 'Nama harus sama dengan buku tabungan' },
        { id: 'ptkp', nama: 'Status pajak (PTKP)', info: 'Status nikah dan jumlah tanggungan' },
      ] },
      { nama: 'Jika sudah punya', isi: [
        { id: 'bpjs-kes', nama: 'Kartu BPJS Kesehatan' },
        { id: 'bpjs-tk', nama: 'Kartu BPJS Ketenagakerjaan' },
      ] },
    ],
    ingat: {
      teks: 'Ijazah asli tidak boleh ditahan sebagai jaminan kerja, kecuali dalam kondisi tertentu.',
      tautan: 'https://jdih.kemnaker.go.id/peraturan/detail/2683/surat-edaran-menteri-nomor-m-5-hk-04-00-v-2025',
      sumber: 'SE Menaker 2025',
    },
  },
];

// `ubah` dan `hilang` mencatat perubahan pengguna pada dokumen bawaan, sehingga daftar awal bisa dikembalikan.
export const KOSONG = { siap: [], tambahan: [], ubah: {}, hilang: [], catatan: '' };

/** Baca isi simpanan. Bagian yang rusak diganti kosong, bagian lain tetap dipakai. */
export function bacaCatatan(teks) {
  let d;
  try { d = JSON.parse(teks); } catch { return KOSONG; }
  if (!d || typeof d !== 'object') return KOSONG;
  const larik = (v) => (Array.isArray(v) ? v : []);
  const teksSaja = (v) => [...new Set(larik(v).filter((s) => typeof s === 'string'))];
  const objek = d.ubah && typeof d.ubah === 'object' ? d.ubah : {};
  return {
    siap: teksSaja(d.siap),
    hilang: teksSaja(d.hilang),
    ubah: Object.fromEntries(Object.entries(objek)
      .filter(([, u]) => u && typeof u.nama === 'string' && u.nama)
      .map(([id, u]) => [id, { nama: u.nama, info: typeof u.info === 'string' ? u.info : '' }])),
    tambahan: larik(d.tambahan).filter((t) => t && typeof t.id === 'string' && typeof t.nama === 'string' && TAHAP.some((x) => x.id === t.tahap)),
    catatan: typeof d.catatan === 'string' ? d.catatan : '',
  };
}

/** Kelompok dokumen satu tahap setelah perubahan pengguna diterapkan. */
export const susun = (tahap, data) => [
  ...tahap.kelompok.map((k) => ({
    ...k, isi: k.isi.filter((d) => !data.hilang.includes(d.id)).map((d) => ({ ...d, ...data.ubah[d.id] })),
  })),
  { nama: 'Tambahan saya', hitung: true, isi: data.tambahan.filter((t) => t.tahap === tahap.id) },
];

const bawaan = (tahap) => tahap.kelompok.flatMap((k) => k.isi.map((d) => d.id));
export const berubah = (tahap, data) => bawaan(tahap).some((id) => data.ubah[id] || data.hilang.includes(id));

export function ubahDokumen(data, id, isi) {
  if (data.tambahan.some((t) => t.id === id)) return { ...data, tambahan: data.tambahan.map((t) => (t.id === id ? { ...t, ...isi } : t)) };
  return { ...data, ubah: { ...data.ubah, [id]: isi } };
}

export function hapusDokumen(data, id) {
  const siap = data.siap.filter((s) => s !== id);
  if (data.tambahan.some((t) => t.id === id)) return { ...data, siap, tambahan: data.tambahan.filter((t) => t.id !== id) };
  return { ...data, siap, hilang: [...data.hilang, id] };
}

/** Kembalikan dokumen bawaan satu tahap. Centang, tambahan, dan catatan tetap. */
export function kembalikan(tahap, data) {
  const id = bawaan(tahap);
  return { ...data, hilang: data.hilang.filter((h) => !id.includes(h)), ubah: Object.fromEntries(Object.entries(data.ubah).filter(([k]) => !id.includes(k))) };
}

/** Jumlah dokumen utama dan tambahan yang sudah siap pada satu tahap. */
export function kemajuan(tahap, data) {
  const id = susun(tahap, data).filter((k) => k.hitung).flatMap((k) => k.isi.map((d) => d.id));
  return { siap: id.filter((i) => data.siap.includes(i)).length, total: id.length };
}
