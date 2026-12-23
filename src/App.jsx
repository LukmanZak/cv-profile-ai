import { useEffect, useRef, useState } from 'react';
import { bacaPdf } from './pdf.js';
import Unggah from './ui/Unggah.jsx';
import Periksa from './ui/Periksa.jsx';
import Jabatan from './ui/Jabatan.jsx';
import Hasil from './ui/Hasil.jsx';
import Peta from './ui/Peta.jsx';
import Notes from './ui/Notes.jsx';
import { jeda, transisi } from './ui/gerak.js';

// Setelah Periksa ada dua jalur: analisis untuk satu jabatan (2, 3) atau rekomendasi pekerjaan (4).
const LANGKAH = ['Unggah', 'Periksa', 'Jabatan', 'Hasil', 'Pekerjaan'];
const ANALISIS = [0, 1, 2, 3];
const REKOMENDASI = [0, 1, 4];

async function panggil(jalur, isi) {
  let res;
  try {
    res = await fetch(`/api/${jalur}`, isi && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  } catch {
    throw new Error('Server tidak merespons. Pastikan npm run dev masih berjalan.');
  }
  const data = await res.json().catch(() => ({ error: 'Jawaban server tidak terbaca.' }));
  if (!res.ok) throw Object.assign(new Error(data.error), { ai: data.ai });
  return data;
}

export default function App() {
  const [langkah, setLangkah] = useState(0);
  const [mode, setMode] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [cv, setCv] = useState(null);
  const [jabatan, setJabatan] = useState(null);
  const [jenjang, setJenjang] = useState(1);
  const [hasil, setHasil] = useState(null);
  const [saran, setSaran] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState(null);
  const giliran = useRef(0);

  useEffect(() => { panggil('status').then((s) => setMode(s.mode), () => {}); }, []);
  useEffect(() => { scrollTo(0, 0); }, [langkah]);

  /** Jalankan satu pekerjaan. Hasil dari pekerjaan lama diabaikan. */
  async function kerjakan(fn, ulang) {
    const n = ++giliran.current;
    setError(null);
    setSibuk(true);
    try {
      await fn(() => n === giliran.current);
    } catch (e) {
      if (n === giliran.current) setError({ pesan: e.message, mock: e.ai && ulang ? () => ulang(true) : null });
    } finally {
      if (n === giliran.current) setSibuk(false);
    }
  }

  const ekstrak = (p, mock = false) => kerjakan(async (aktif) => {
    const [data] = await Promise.all([panggil('ekstrak', { baris: p.baris, mock }), jeda(1500)]);
    if (aktif()) setCv(data);
  }, (m) => ekstrak(p, m));

  async function buka(nama, ambil) {
    let p;
    await kerjakan(async (aktif) => {
      const isi = { nama, ...(await bacaPdf(await ambil())) };
      if (!aktif()) return;
      p = isi;
      transisi(() => { setPdf(isi); setCv(null); setHasil(null); setSaran(null); setJabatan(null); setLangkah(1); });
    });
    if (p) await ekstrak(p);
  }

  const nilai = (mock = false) => kerjakan(async (aktif) => {
    const [data] = await Promise.all([panggil('nilai', { cv, jabatan, jenjang, mock }), jeda(1600)]);
    if (aktif()) transisi(() => { setHasil(data); setLangkah(3); });
  }, nilai);

  const cariKerja = (mock = false) => kerjakan(async (aktif) => {
    const [data] = await Promise.all([saran ?? panggil('pekerjaan', { cv, mock }), jeda(saran ? 0 : 900)]);
    if (aktif()) transisi(() => { setSaran(data); setLangkah(4); });
  }, cariKerja);

  const ke = (i) => {
    giliran.current++;
    setSibuk(false);
    setError(null);
    transisi(() => setLangkah(i));
  };
  // Hasil lama tidak berlaku lagi jika datanya diubah.
  const ubahCv = (fn) => { setCv(fn); setHasil(null); setSaran(null); };
  const bisa = [true, !!cv, !!cv, !!hasil, !!saran];
  const jalur = langkah === 4 ? REKOMENDASI : ANALISIS;

  return (
    <>
      <header className="bar">
        <ol>
          {jalur.map((i, n) => (
            <li key={i} className={i < langkah ? 'lewat' : ''}>
              <button disabled={!bisa[i] || i === langkah} aria-current={i === langkah ? 'step' : undefined} onClick={() => ke(i)}>
                <i>{i < langkah ? '✓' : n + 1}</i><span>{LANGKAH[i]}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="alat">
          {mode && <span className={`mode ${mode}`} title={mode === 'ai' ? 'Teks CV dikirim ke Gemini, tanpa kontak dan data pribadi' : 'Isi GEMINI_API_KEY di .env untuk memakai AI'}>{mode === 'ai' ? 'AI aktif' : 'Mode mock'}</span>}
          <Notes />
        </div>
      </header>
      {error && (
        <div className="error" role="alert">
          <p>{error.pesan}</p>
          {error.mock && <button className="btn" onClick={error.mock}>Lanjut dengan mock</button>}
          {langkah === 1 && !cv && <button className="btn" onClick={() => ekstrak(pdf)}>Coba lagi</button>}
        </div>
      )}
      {langkah === 0 && <Unggah buka={buka} sibuk={sibuk} gagal={(pesan) => setError({ pesan })} />}
      {langkah === 1 && <Periksa pdf={pdf} cv={cv} sibuk={sibuk} ubah={ubahCv} lanjut={() => ke(2)} pekerjaan={() => cariKerja()} />}
      {langkah === 2 && <Jabatan pilih={jabatan} setPilih={(j) => { setJabatan(j); if (j !== jabatan) setHasil(null); }} jenjang={jenjang} setJenjang={(n) => { setJenjang(n); setHasil(null); }} sibuk={sibuk} nilai={() => nilai()} />}
      {langkah === 3 && <Hasil hasil={hasil} cv={cv} pdf={pdf} ganti={() => ke(2)} />}
      {langkah === 4 && <Peta data={saran} cv={cv} pdf={pdf} />}
    </>
  );
}
