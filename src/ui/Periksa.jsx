import { useMemo, useState } from 'react';
import Halaman from './Halaman.jsx';

let nomor = 0;
const idBaru = () => `n${++nomor}`;

/** Kaitkan tiap baris CV dengan jenis datanya, untuk warna sorotan. */
export function jenisBaris(cv) {
  const m = new Map();
  const add = (jenis, o) => o?.src?.forEach((s) => m.set(s, jenis));
  if (!cv) return m;
  for (const f of ['nama', 'posisi', 'email', 'telepon', 'ringkasan']) add('profil', cv[f]);
  cv.pengalaman.forEach((p) => { add('pengalaman', p); p.poin.forEach((x) => add('pengalaman', x)); });
  cv.pendidikan.forEach((p) => add('pendidikan', p));
  [...cv.keahlian, ...cv.bahasa].forEach((p) => add('keahlian', p));
  cv.sertifikasi.forEach((p) => add('sertifikasi', p));
  return m;
}

function Isian({ label, value, onChange, area, ...sisa }) {
  const Tag = area ? 'textarea' : 'input';
  return <Tag aria-label={label} placeholder={label} title={label} rows={area ? 1 : undefined} value={value} onChange={(e) => onChange(e.target.value)} {...sisa} />;
}
const Hapus = ({ nama, onClick }) => <button className="hapus" aria-label={`Hapus ${nama || 'baris'}`} title="Hapus" onClick={onClick}>×</button>;

function Blok({ jenis, judul, jumlah, tambah, children }) {
  return (
    <section className={`blok ${jenis}`}>
      <h2><i />{judul}{jumlah !== undefined && <small>{jumlah}</small>}{tambah && <button onClick={tambah} aria-label={`Tambah ${judul.toLowerCase()}`} title="Tambah">+</button>}</h2>
      {children}
    </section>
  );
}

export default function Periksa({ pdf, cv, sibuk, ubah, lanjut, pekerjaan }) {
  const [aktif, setAktif] = useState(() => new Set());
  const jenis = useMemo(() => jenisBaris(cv), [cv]);
  const kotak = (n) => pdf.baris.filter((b) => b.halaman === n && jenis.has(b.id)).map((b) => ({ ...b, jenis: jenis.get(b.id) }));

  const sorot = (src) => ({ onFocus: () => setAktif(new Set(src)), onMouseEnter: () => setAktif(new Set(src)) });
  const teks = (f) => (v) => ubah((c) => ({ ...c, [f]: { ...c[f], teks: v } }));
  const set = (f, id, patch) => ubah((c) => ({ ...c, [f]: c[f].map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)) }));
  const buang = (f, id) => ubah((c) => ({ ...c, [f]: c[f].filter((x) => x.id !== id) }));
  const tambah = (f, isi) => () => ubah((c) => ({ ...c, [f]: [...c[f], { id: idBaru(), src: [], ...isi }] }));

  const chip = (f, x) => (
    <span className="chip" key={x.id} {...sorot(x.src)}>
      <Isian label="Nama" value={x.nama} onChange={(v) => set(f, x.id, { nama: v })} />
      <Hapus nama={x.nama} onClick={() => buang(f, x.id)} />
    </span>
  );

  return (
    <main className="periksa">
      <div className="berkas">
        {pdf.halaman.map((h) => (
          <Halaman key={h.n} doc={pdf.doc} ukuran={h} kotak={kotak(h.n)} aktif={aktif} onPilih={(id) => setAktif(new Set([id]))}>
            {!cv && sibuk && <div className="pindai" />}
          </Halaman>
        ))}
      </div>

      {!cv ? (
        <div className="data tunggu" aria-live="polite">
          <h1>{sibuk ? 'Membaca CV…' : 'CV belum terbaca'}</h1>
          {sibuk && ['profil', 'pengalaman', 'pendidikan', 'keahlian'].map((j) => <div key={j} className={`rangka ${j}`}><i /><i /><i /></div>)}
        </div>
      ) : (
        <div className="data" onMouseLeave={() => setAktif(new Set())}>
          <div className="kepala">
            <h1>Sudah benar?</h1>
            {cv.disembunyikan.length > 0 && <span className="aman">{cv.disembunyikan.length} data pribadi disembunyikan</span>}
          </div>

          <Blok jenis="profil" judul="Profil">
            <div className="dua">
              {[['nama', 'Nama'], ['posisi', 'Posisi'], ['email', 'Email'], ['telepon', 'Telepon']].map(([f, l]) => (
                <div key={f} {...sorot(cv[f].src)}><Isian label={l} value={cv[f].teks} onChange={teks(f)} /></div>
              ))}
            </div>
            <div {...sorot(cv.ringkasan.src)}><Isian area label="Ringkasan" value={cv.ringkasan.teks} onChange={teks('ringkasan')} /></div>
          </Blok>

          <Blok jenis="pengalaman" judul="Pengalaman" jumlah={cv.pengalaman.length}
            tambah={tambah('pengalaman', { jabatan: '', perusahaan: '', mulai: '', selesai: '', poin: [] })}>
            {cv.pengalaman.map((p) => (
              <div className="kerja" key={p.id}>
                <div className="baris" {...sorot(p.src)}>
                  <Isian label="Jabatan" className="tebal" value={p.jabatan} onChange={(v) => set('pengalaman', p.id, { jabatan: v })} />
                  <Hapus nama={p.jabatan} onClick={() => buang('pengalaman', p.id)} />
                </div>
                <div className="baris rinci" {...sorot(p.src)}>
                  <Isian label="Perusahaan" value={p.perusahaan} onChange={(v) => set('pengalaman', p.id, { perusahaan: v })} />
                  <Isian label="Mulai" className="tgl" value={p.mulai} onChange={(v) => set('pengalaman', p.id, { mulai: v })} />
                  <span>–</span>
                  <Isian label="Selesai" className="tgl" value={p.selesai} onChange={(v) => set('pengalaman', p.id, { selesai: v })} />
                </div>
                {p.poin.map((x) => (
                  <div className="baris poin" key={x.id} {...sorot(x.src)}>
                    <Isian area label="Tugas atau pencapaian" value={x.teks}
                      onChange={(v) => set('pengalaman', p.id, (q) => ({ poin: q.poin.map((y) => (y.id === x.id ? { ...y, teks: v } : y)) }))} />
                    <Hapus nama={x.teks} onClick={() => set('pengalaman', p.id, (q) => ({ poin: q.poin.filter((y) => y.id !== x.id) }))} />
                  </div>
                ))}
                <button className="tautan" onClick={() => set('pengalaman', p.id, (q) => ({ poin: [...q.poin, { id: idBaru(), teks: '', src: [] }] }))}>Tambah pencapaian</button>
              </div>
            ))}
          </Blok>

          <Blok jenis="pendidikan" judul="Pendidikan" jumlah={cv.pendidikan.length} tambah={tambah('pendidikan', { gelar: '', institusi: '', tahun: '' })}>
            {cv.pendidikan.map((p) => (
              <div className="baris" key={p.id} {...sorot(p.src)}>
                <Isian label="Gelar" className="tebal" value={p.gelar} onChange={(v) => set('pendidikan', p.id, { gelar: v })} />
                <Isian label="Institusi" value={p.institusi} onChange={(v) => set('pendidikan', p.id, { institusi: v })} />
                <Isian label="Tahun" className="tahun" value={p.tahun} onChange={(v) => set('pendidikan', p.id, { tahun: v })} />
                <Hapus nama={p.gelar || p.institusi} onClick={() => buang('pendidikan', p.id)} />
              </div>
            ))}
          </Blok>

          <Blok jenis="keahlian" judul="Keahlian" jumlah={cv.keahlian.length} tambah={tambah('keahlian', { nama: '' })}>
            <div className="chips">{cv.keahlian.map((x) => chip('keahlian', x))}</div>
          </Blok>
          <Blok jenis="keahlian" judul="Bahasa" jumlah={cv.bahasa.length} tambah={tambah('bahasa', { nama: '' })}>
            <div className="chips">{cv.bahasa.map((x) => chip('bahasa', x))}</div>
          </Blok>
          <Blok jenis="sertifikasi" judul="Sertifikasi" jumlah={cv.sertifikasi.length} tambah={tambah('sertifikasi', { nama: '' })}>
            <div className="chips">{cv.sertifikasi.map((x) => chip('sertifikasi', x))}</div>
          </Blok>

          <div className="lanjut">
            <button className="btn utama besar" disabled={sibuk} onClick={lanjut}>Analisis CV</button>
            <button className="btn besar ungu" disabled={sibuk} onClick={pekerjaan}>{sibuk ? 'Mencocokkan…' : 'Rekomendasi pekerjaan'}</button>
          </div>
        </div>
      )}
    </main>
  );
}
