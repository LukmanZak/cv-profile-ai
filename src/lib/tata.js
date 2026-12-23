/**
 * Ubah potongan teks PDF menjadi baris dengan urutan baca yang benar.
 * items: [{ text, x, y, w, size }] dengan y dihitung dari atas halaman.
 */
export function susunBaris(items, lebar, halaman = 1) {
  const isi = items.filter((i) => i.text.trim()).sort((a, b) => a.y - b.y || a.x - b.x);

  // Kelompokkan per garis dasar, lalu pecah jika ada jarak lebar di antaranya.
  const dasar = [];
  for (const it of isi) {
    const g = dasar.find((d) => Math.abs(d.y - it.y) < 2.5);
    if (g) g.items.push(it); else dasar.push({ y: it.y, items: [it] });
  }
  const seg = [];
  for (const g of dasar) {
    let kini = null;
    for (const it of g.items.sort((a, b) => a.x - b.x)) {
      const jarak = kini ? it.x - (kini.x + kini.w) : 0;
      const peluru = kini && /^[•▪●*\-–]$/.test(kini.text.trim());
      if (kini && (jarak < it.size * 1.6 || (peluru && jarak < it.size * 4))) {
        kini.text += (jarak > it.size * 0.15 && !/\s$/.test(kini.text) ? ' ' : '') + it.text;
        kini.w = it.x + it.w - kini.x;
        kini.size = Math.max(kini.size, it.size);
      } else {
        kini = { text: it.text, x: it.x, y: g.y, w: it.w, size: it.size };
        seg.push(kini);
      }
    }
  }
  return urutkan(seg, lebar).map((s) => ({
    halaman, x: s.x, y: s.y - s.size * 0.95, w: s.w, h: s.size * 1.25, size: s.size, text: s.text.replace(/\s+/g, ' ').trim(),
  }));
}

/** Cari celah antar kolom. Tanggal rata kanan bukan kolom karena selalu sejajar dengan teks di kirinya. */
function urutkan(seg, lebar) {
  let batas = 0;
  let terbaik = Infinity;
  for (let x = lebar * 0.22; x <= lebar * 0.75; x += 4) {
    const lintas = seg.filter((s) => s.x < x - 1 && s.x + s.w > x + 1).length;
    const kiri = seg.filter((s) => s.x + s.w <= x + 1);
    const kanan = seg.filter((s) => s.x >= x - 1);
    const kecil = kiri.length < kanan.length ? kiri : kanan;
    const besar = kecil === kiri ? kanan : kiri;
    if (kecil.length < 5 || lintas > seg.length * 0.12 || lintas >= terbaik) continue;
    const sejajar = kecil.filter((s) => besar.some((t) => Math.abs(s.y - t.y) < 2.5)).length / kecil.length;
    if (sejajar > 0.85) continue;
    terbaik = lintas;
    batas = x;
  }
  const atas = (a, b) => a.y - b.y || a.x - b.x;
  if (!batas) return seg.sort(atas);
  const lintas = seg.filter((s) => s.x < batas - 1 && s.x + s.w > batas + 1).sort(atas);
  const sisi = seg.filter((s) => !lintas.includes(s));
  const kiri = sisi.filter((s) => s.x < batas).sort(atas);
  const kanan = sisi.filter((s) => s.x >= batas).sort(atas);
  // Kolom dengan huruf terbesar (biasanya nama) dibaca lebih dulu.
  const besar = (l) => Math.max(...l.map((s) => s.size));
  return [...lintas, ...(besar(kanan) > besar(kiri) ? [...kanan, ...kiri] : [...kiri, ...kanan])];
}

/** Baca semua halaman dari dokumen pdf.js. */
export async function bacaDokumen(doc, maks = 10) {
  const baris = [];
  const halaman = [];
  for (let n = 1; n <= Math.min(doc.numPages, maks); n++) {
    const page = await doc.getPage(n);
    const [x0, y0, x1, y1] = page.view;
    halaman.push({ n, lebar: x1 - x0, tinggi: y1 - y0 });
    const { items } = await page.getTextContent();
    baris.push(...susunBaris(items.filter((i) => 'str' in i).map((i) => ({
      text: i.str, x: i.transform[4] - x0, y: y1 - i.transform[5], w: i.width, size: Math.hypot(i.transform[2], i.transform[3]) || 10,
    })), x1 - x0, n));
  }
  return { halaman, baris: baris.map((b, i) => ({ id: `L${i + 1}`, ...b })) };
}
