import { useEffect, useRef, useState } from 'react';
import { bukaPdf } from '../pdf.js';
import Halaman from './Halaman.jsx';

const CONTOH = [
  ['cv-rani-data-analyst.pdf', 'Data analyst', 'biru'],
  ['cv-arga-ml-engineer.pdf', 'ML engineer', 'ungu'],
  ['cv-dimas-hr-generalist.pdf', 'HR generalist', 'oranye'],
  ['cv-sari-customer-service.pdf', 'Customer service', 'hijau'],
];
const url = (f) => `${import.meta.env.BASE_URL}contoh/${f}`;
const unduh = async (f) => {
  const res = await fetch(url(f));
  if (!res.ok) throw new Error('CV contoh tidak ditemukan. Jalankan npm run dummy.');
  return res.arrayBuffer();
};

function Sampul({ file }) {
  const [doc, setDoc] = useState(null);
  useEffect(() => {
    let batal = false;
    let d;
    unduh(file).then((b) => bukaPdf(new Uint8Array(b))).then((x) => { d = x; if (batal) x.loadingTask.destroy(); else setDoc(x); }).catch(() => {});
    return () => { batal = true; d?.loadingTask.destroy(); };
  }, [file]);
  return doc ? <Halaman doc={doc} ukuran={A4} /> : <div className="halaman" style={{ aspectRatio: '595 / 842' }} />;
}
const A4 = { n: 1, lebar: 595.28, tinggi: 841.89 };

export default function Unggah({ buka, sibuk, gagal }) {
  const input = useRef(null);
  const [seret, setSeret] = useState(false);
  const pilih = (f) => {
    if (!f || sibuk) return;
    if (!/\.pdf$/i.test(f.name)) gagal('Gunakan file PDF.');
    else if (f.size > 10 * 1024 * 1024) gagal('File lebih dari 10 MB.');
    else buka(f.name, () => f.arrayBuffer());
  };
  return (
    <main className="unggah">
      <h1>Baca potensi dari sebuah CV</h1>
      <div className={`drop${seret ? ' seret' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setSeret(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSeret(false); }}
        onDrop={(e) => { e.preventDefault(); setSeret(false); pilih(e.dataTransfer.files[0]); }}>
        <button className="btn utama besar" disabled={sibuk} onClick={() => input.current.click()}>{sibuk ? 'Membuka…' : 'Pilih PDF'}</button>
        <span>{seret ? 'Lepaskan di sini' : 'atau seret ke sini'}</span>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { pilih(e.target.files[0]); e.target.value = ''; }} />
      </div>
      <h2>Coba dengan CV contoh</h2>
      <div className="sampul">
        {CONTOH.map(([f, label, warna]) => (
          <button key={f} className={warna} disabled={sibuk} onClick={() => buka(f, () => unduh(f))}>
            <div aria-hidden="true"><Sampul file={f} /></div>
            <b>{label}</b>
          </button>
        ))}
      </div>
    </main>
  );
}
