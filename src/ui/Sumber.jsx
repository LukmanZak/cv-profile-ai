import { useEffect, useMemo, useRef } from 'react';
import Halaman from './Halaman.jsx';

export default function Sumber({ bukti, pdf, tutup }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  const aktif = useMemo(() => new Set(bukti.src), [bukti]);
  const kotak = pdf.baris.filter((b) => aktif.has(b.id)).map((b) => ({ ...b, jenis: 'pengalaman' }));
  const hal = pdf.halaman.find((h) => h.n === kotak[0]?.halaman) ?? pdf.halaman[0];
  return (
    <dialog ref={ref} onClose={tutup} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }} aria-label="Sumber di CV">
      <button className="btn" onClick={() => ref.current.close()}>Tutup</button>
      <Halaman doc={pdf.doc} ukuran={hal} kotak={kotak.filter((k) => k.halaman === hal.n)} aktif={aktif} />
    </dialog>
  );
}
