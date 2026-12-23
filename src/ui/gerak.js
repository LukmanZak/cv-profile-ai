import { flushSync } from 'react-dom';
import { useEffect, useState } from 'react';

export const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const jeda = (ms) => new Promise((r) => setTimeout(r, tenang() ? 0 : ms));

export function transisi(fn) {
  if (!document.startViewTransition || document.hidden || tenang()) { fn(); return; }
  const t = document.startViewTransition(() => flushSync(fn));
  t.ready.catch(() => {});
  // Jendela yang tertutup tidak menggambar frame. Jangan sampai halaman ikut tertahan.
  setTimeout(() => t.skipTransition(), 700);
}

/** Angka yang menghitung naik. Selalu berakhir di nilai yang benar. */
export function useHitung(nilai, ms = 900) {
  const [n, setN] = useState(() => (tenang() ? nilai : 0));
  useEffect(() => {
    if (tenang()) { setN(nilai); return undefined; }
    const mulai = performance.now();
    const t = setInterval(() => {
      const p = Math.min(1, (performance.now() - mulai) / ms);
      setN(Math.round(nilai * (1 - (1 - p) ** 3)));
      if (p === 1) clearInterval(t);
    }, 24);
    return () => clearInterval(t);
  }, [nilai, ms]);
  return n;
}
