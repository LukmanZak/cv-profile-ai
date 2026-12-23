import { useEffect, useRef, useState } from 'react';
import { TAHAP, bacaCatatan, berubah, hapusDokumen, kemajuan, kembalikan, susun, ubahDokumen } from '../lib/dokumen.js';

const KUNCI = 'cv-profil:notes';
// localStorage bisa diblokir browser. Notes tetap jalan, hanya tidak tersimpan.
const muat = () => { try { return localStorage.getItem(KUNCI); } catch { return null; } };
const simpan = (d) => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); return true; } catch { return false; } };

const GAMBAR = {
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  hapus: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  simpan: 'M5 13l4.5 4.5L19 7',
  batal: 'M6 6l12 12M18 6L6 18',
};
const Ikon = ({ nama }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={GAMBAR[nama]} /></svg>;

function Ubah({ dok, simpan, batal }) {
  const [nama, setNama] = useState(dok.nama);
  const [info, setInfo] = useState(dok.info ?? '');
  const kirim = (e) => {
    e.preventDefault();
    if (nama.trim()) simpan({ nama: nama.trim(), info: info.trim() });
  };
  // Esc hanya membatalkan edit, bukan menutup panel.
  const tombol = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); batal(); } };
  return (
    <form className="ubah" onSubmit={kirim} onKeyDown={tombol}>
      <div>
        <input autoFocus value={nama} onChange={(e) => setNama(e.target.value)} maxLength={80} placeholder="Nama dokumen" aria-label="Nama dokumen" />
        <input value={info} onChange={(e) => setInfo(e.target.value)} maxLength={120} placeholder="Keterangan" aria-label="Keterangan" />
      </div>
      <button className="ikon simpan" aria-label="Simpan" title="Simpan" disabled={!nama.trim()}><Ikon nama="simpan" /></button>
      <button type="button" className="ikon buang" aria-label="Batal" title="Batal" onClick={batal}><Ikon nama="batal" /></button>
    </form>
  );
}

export default function Notes() {
  const ref = useRef(null);
  const [data, setData] = useState(() => bacaCatatan(muat()));
  const [pilih, setPilih] = useState(TAHAP[0].id);
  const [baru, setBaru] = useState('');
  const [edit, setEdit] = useState(null);
  const [tersimpan, setTersimpan] = useState(true);
  useEffect(() => { setTersimpan(simpan(data)); }, [data]);

  const tahap = TAHAP.find((t) => t.id === pilih);
  const { siap, total } = kemajuan(tahap, data);
  const centang = (id) => setData((d) => ({ ...d, siap: d.siap.includes(id) ? d.siap.filter((s) => s !== id) : [...d.siap, id] }));
  // Kembalikan fokus ke tombol edit supaya pengguna keyboard tidak kehilangan posisi.
  const selesai = (id) => { setEdit(null); requestAnimationFrame(() => document.getElementById(`edit-${id}`)?.focus()); };
  const tambah = (e) => {
    e.preventDefault();
    const nama = baru.trim();
    if (!nama) return;
    setData((d) => ({ ...d, tambahan: [...d.tambahan, { id: `x${Date.now()}`, nama, tahap: pilih }] }));
    setBaru('');
  };

  const dokumen = (d) => (edit === d.id ? (
    <li key={d.id}><Ubah dok={d} simpan={(isi) => { setData((x) => ubahDokumen(x, d.id, isi)); selesai(d.id); }} batal={() => selesai(d.id)} /></li>
  ) : (
    <li key={d.id}>
      <label>
        <input type="checkbox" checked={data.siap.includes(d.id)} onChange={() => centang(d.id)} />
        <span>{d.nama}{d.info && <small>{d.info}</small>}</span>
      </label>
      <div className="aksi">
        <button id={`edit-${d.id}`} className="ikon" aria-label={`Edit ${d.nama}`} title="Edit" onClick={() => setEdit(d.id)}><Ikon nama="edit" /></button>
        <button className="ikon buang" aria-label={`Hapus ${d.nama}`} title="Hapus" onClick={() => setData((x) => hapusDokumen(x, d.id))}><Ikon nama="hapus" /></button>
      </div>
    </li>
  ));

  return (
    <>
      <button className="btn buka-notes" aria-haspopup="dialog" onClick={() => ref.current.showModal()}>
        Notes<b aria-label={`${siap} dari ${total} dokumen siap`}>{siap}/{total}</b>
      </button>
      <dialog ref={ref} className="notes" aria-labelledby="judul-notes" onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
        <div className="isi-notes">
          <header>
            <h1 id="judul-notes">Notes</h1>
            <button className="btn" onClick={() => ref.current.close()}>Tutup</button>
          </header>
          <div className="jenjang" role="radiogroup" aria-label="Tahap">
            {TAHAP.map((t) => (
              <label key={t.id}><input type="radio" name="tahap-notes" checked={t.id === pilih} onChange={() => { setPilih(t.id); setEdit(null); }} />{t.nama}</label>
            ))}
          </div>
          <div className={`maju ${total && siap === total ? 'penuh-maju' : ''}`}>
            <i><i style={{ transform: `scaleX(${total ? siap / total : 0})` }} /></i>
            <span>{siap} dari {total} siap</span>
          </div>
          <div key={pilih} className="daftar">
            {susun(tahap, data).map((k, i, semua) => (
              <section key={k.nama}>
                <h2>{k.nama}</h2>
                <ul>{k.isi.map(dokumen)}</ul>
                {i === semua.length - 1 && (
                  <form className="tambah" onSubmit={tambah}>
                    <input value={baru} onChange={(e) => setBaru(e.target.value)} maxLength={80} placeholder="Nama dokumen" aria-label="Dokumen baru" />
                    <button className="btn" disabled={!baru.trim()}>Tambah</button>
                  </form>
                )}
              </section>
            ))}
            {berubah(tahap, data) && <button className="awal" onClick={() => { setEdit(null); setData((d) => kembalikan(tahap, d)); }}>Kembalikan daftar awal</button>}
            {tahap.ingat && <p className="ingat">{tahap.ingat.teks} <a href={tahap.ingat.tautan} target="_blank" rel="noreferrer">{tahap.ingat.sumber}</a></p>}
          </div>
          <h2><label htmlFor="tulis-notes">Catatan</label></h2>
          <textarea id="tulis-notes" value={data.catatan} onChange={(e) => setData((d) => ({ ...d, catatan: e.target.value }))} placeholder="Tenggat, kontak HR, jadwal interview" />
          {!tersimpan && <p className="ingat" role="status">Browser memblokir penyimpanan. Isi Notes hilang jika halaman ditutup.</p>}
        </div>
      </dialog>
    </>
  );
}
