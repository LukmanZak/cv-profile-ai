import { useEffect, useRef } from 'react';

/** Satu halaman PDF dengan sorotan di atasnya. */
export default function Halaman({ doc, ukuran, kotak = [], aktif, onPilih, children }) {
  const kanvas = useRef(null);
  const kena = useRef(null);
  useEffect(() => {
    let tugas;
    let batal = false;
    doc.getPage(ukuran.n).then((page) => {
      if (batal) return;
      const c = kanvas.current;
      const skala = (Math.max(c.parentElement.clientWidth, 300) / ukuran.lebar) * Math.min(devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: skala });
      c.width = viewport.width;
      c.height = viewport.height;
      tugas = page.render({ canvas: c, viewport });
      tugas.promise.catch(() => {});
    }, () => {});
    return () => { batal = true; tugas?.cancel(); };
  }, [doc, ukuran]);

  const kunci = [...(aktif ?? [])].join();
  useEffect(() => { kena.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [kunci]);

  const pertama = kotak.find((k) => aktif?.has(k.id))?.id;
  const p = (v, t) => `${(100 * v) / t}%`;
  return (
    <div className="halaman" style={{ aspectRatio: `${ukuran.lebar} / ${ukuran.tinggi}` }}>
      <canvas ref={kanvas} />
      {kotak.map((k, i) => (
        <span key={k.id} ref={k.id === pertama ? kena : null}
          className={`kotak ${k.jenis}${aktif?.has(k.id) ? ' aktif' : ''}`} onClick={() => onPilih?.(k.id)}
          style={{ left: p(k.x - 3, ukuran.lebar), top: p(k.y - 1, ukuran.tinggi), width: p(k.w + 6, ukuran.lebar), height: p(k.h + 2, ukuran.tinggi), '--i': i }} />
      ))}
      {children}
    </div>
  );
}
