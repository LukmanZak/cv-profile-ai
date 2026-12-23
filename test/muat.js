import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { bacaDokumen } from '../src/lib/tata.js';

export const muat = async (n) => {
  const data = new Uint8Array(readFileSync(new URL(`../public/contoh/${n}.pdf`, import.meta.url)));
  return (await bacaDokumen(await getDocument({ data, verbosity: 0 }).promise)).baris;
};
