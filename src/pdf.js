import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pekerja from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { bacaDokumen } from './lib/tata.js';

GlobalWorkerOptions.workerSrc = pekerja;

export const bukaPdf = (data) => getDocument({ data }).promise;

export async function bacaPdf(buffer) {
  let doc;
  try {
    doc = await bukaPdf(new Uint8Array(buffer));
  } catch (e) {
    throw new Error(e.name === 'PasswordException' ? 'PDF ini dikunci kata sandi. Buka kuncinya dulu.' : 'PDF ini rusak atau tidak bisa dibaca.');
  }
  const { halaman, baris } = await bacaDokumen(doc);
  if (baris.length < 3) throw new Error('Tidak ada teks di PDF ini. Kemungkinan hasil scan atau foto.');
  return { doc, halaman, baris };
}
