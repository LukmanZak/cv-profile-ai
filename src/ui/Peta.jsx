import { useMemo, useRef, useState } from 'react';
import { DASAR, cocok, teratas } from '../lib/pekerjaan.js';
import { tenang, useHitung } from './gerak.js';
import Sumber from './Sumber.jsx';

const L = 760;
const T = 600;
// Titik tengah tiap pekerjaan, dari yang paling cocok: kanan dan kiri bergantian.
const TITIK = [[640, 215], [120, 215], [640, 385], [120, 385], [575, 60], [185, 60], [575, 540], [185, 540]];
const garis = ([x, y]) => {
  const kx = L / 2 + (x - L / 2) * 0.45;
  return `M${L / 2} ${T / 2} C${kx} ${T / 2} ${kx} ${y} ${x} ${y}`;
};
const kuat = (s) => (s.nilai >= 1 ? 'penuh' : s.nilai ? 'separuh' : 'kosong');
const KET = { penuh: 'Terbukti di pekerjaan', separuh: 'Ada di CV', kosong: 'Belum terlihat' };

function Rinci({ k, dasar, pdf }) {
  const [bukti, setBukti] = useState(null);
  const n = useHitung(k.persen[dasar], 600);
  const c = cocok(k.persen[dasar]);
  const syarat = k.syarat.filter((s) => dasar === 'semua' || s.jenis === dasar);
  const ada = syarat.filter((s) => s.nilai);
  const belum = syarat.filter((s) => !s.nilai);
  return (
    <aside className={`sebab ${c.warna}`} aria-live="polite">
      <header><b className="angka">{n}<small>%</small></b><div><h2>{k.nama}</h2><span>{c.nama}</span></div></header>
      <p>{k.alasan}</p>
      {ada.length > 0 && <><h3>Kenapa cocok</h3><ul>{ada.map((s, i) => (
        <li key={s.jenis + s.nama} style={{ '--i': i }}>
          <i className={kuat(s)} role="img" aria-label={KET[kuat(s)]} title={KET[kuat(s)]} />
          <div><b>{s.nama}</b>
            {s.bukti[0].src.length ? <button title="Lihat di CV" onClick={() => setBukti(s.bukti[0])}>{s.bukti[0].teks}</button> : <span>{s.bukti[0].teks}</span>}</div>
        </li>
      ))}</ul></>}
      {belum.length > 0 && <><h3>Perlu disiapkan</h3><p className="belum">{belum.map((s) => <span key={s.jenis + s.nama}>{s.nama}</span>)}</p></>}
      {bukti && <Sumber bukti={bukti} pdf={pdf} tutup={() => setBukti(null)} />}
    </aside>
  );
}

export default function Peta({ data, cv, pdf }) {
  const [dasar, setDasar] = useState('semua');
  const [pilih, setPilih] = useState(null);
  const samping = useRef(null);
  const daftar = useMemo(() => teratas(data.pekerjaan, dasar), [data, dasar]);
  const aktif = daftar.find((k) => k.nama === pilih) ?? daftar[0];

  const buka = (k) => {
    setPilih(k.nama);
    if (matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => samping.current?.scrollIntoView({ behavior: tenang() ? 'auto' : 'smooth', block: 'start' }));
  };

  return (
    <main className="peta">
      <div className="kepala">
        <h1>Pekerjaan yang cocok</h1>
        <div className="jenjang" role="radiogroup" aria-label="Dasar kecocokan">
          {DASAR.map(([id, l]) => <label key={id}><input type="radio" name="dasar" checked={dasar === id} onChange={() => setDasar(id)} />{l}</label>)}
        </div>
      </div>
      {!aktif ? <p className="hampa">Belum ada pekerjaan yang cocok. Tambahkan pengalaman atau skill di langkah Periksa.</p> : (
        <div className="isi-peta">
          <div className="jaring">
            <svg viewBox={`0 0 ${L} ${T}`} aria-hidden="true">
              {daftar.map((k, i) => (
                <g key={`${dasar}-${k.nama}`} className={`${cocok(k.persen[dasar]).warna}${k === aktif ? ' aktif' : ''}`} style={{ '--i': i }}>
                  <path className="urat" d={garis(TITIK[i])} pathLength="100" strokeWidth={1.5 + k.persen[dasar] / 22} />
                  <path className="denyut" d={garis(TITIK[i])} pathLength="100" />
                </g>
              ))}
            </svg>
            <div className="inti-peta"><b>{cv.nama.teks || 'Kandidat'}</b><span>{cv.posisi.teks}</span></div>
            <ul>
              {daftar.map((k, i) => (
                <li key={k.nama} className={cocok(k.persen[dasar]).warna} style={{ '--i': i, left: `${(100 * TITIK[i][0]) / L}%`, top: `${(100 * TITIK[i][1]) / T}%` }}>
                  <button aria-pressed={k === aktif} onClick={() => buka(k)}>
                    <strong>{k.persen[dasar]}%</strong>
                    <span><b>{k.nama}</b>
                      <em aria-hidden="true">{k.syarat.filter((s) => dasar === 'semua' || s.jenis === dasar).map((s) => <i key={s.jenis + s.nama} className={kuat(s)} />)}</em></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div ref={samping} className="samping"><Rinci key={`${aktif.nama}-${dasar}`} k={aktif} dasar={dasar} pdf={pdf} /></div>
        </div>
      )}
      <p className="legenda"><i className="titik penuh" />{KET.penuh}<i className="titik separuh" />{KET.separuh}<i className="titik kosong" />{KET.kosong}</p>
      <p className="catatan">{data.mode === 'mock' ? 'Dicocokkan dengan aturan sederhana, bukan AI.' : `Dicocokkan oleh ${data.model}`}</p>
    </main>
  );
}
