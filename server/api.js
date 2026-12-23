import { ekstrak } from '../src/lib/ekstrak.js';
import { rakit } from '../src/lib/nilai.js';
import { JABATAN, JENJANG } from '../src/lib/kompetensi.js';
import { rakitPekerjaan } from '../src/lib/pekerjaan.js';
import { AiError, CADANGAN, ekstrakAi, nilaiAi, pekerjaanAi } from './ai.js';

const MAKS = 1024 * 1024;
const gagal = (status, pesan) => Object.assign(new Error(pesan), { status });

async function badan(req) {
  // Wajib JSON agar situs lain tidak bisa memakai API key lewat form biasa.
  if (!/^application\/json/i.test(req.headers['content-type'] ?? '')) throw gagal(415, 'Kirim data dalam format JSON.');
  const potong = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > MAKS) throw gagal(413, 'CV terlalu panjang.');
    potong.push(c);
  }
  try { return JSON.parse(Buffer.concat(potong).toString('utf8')); } catch { throw gagal(400, 'Data tidak terbaca.'); }
}

const barisSah = (b) => Array.isArray(b) && b.length > 0 && b.length <= 2000
  && b.every((x) => typeof x?.id === 'string' && typeof x.text === 'string' && Number.isFinite(x.size) && Number.isFinite(x.x));
const teksSemua = (l, kunci) => Array.isArray(l) && l.every((x) => x && kunci.every((k) => typeof x[k] === 'string'));
const cvSah = (cv) => cv && teksSemua(cv.pengalaman, ['jabatan', 'perusahaan', 'mulai', 'selesai'])
  && cv.pengalaman.every((p) => teksSemua(p.poin, ['teks'])) && teksSemua(cv.keahlian, ['nama']) && teksSemua(cv.sertifikasi, ['nama']);

export function buatApi(env) {
  const cadangan = env.GEMINI_FALLBACK?.split(',').map((m) => m.trim()).filter(Boolean);
  const cfg = {
    apiKey: env.GEMINI_API_KEY?.trim(),
    models: [env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash', ...(cadangan?.length ? cadangan : CADANGAN)],
  };
  const pakaiAi = (b) => !!cfg.apiKey && !b.mock;
  const rute = {
    'GET /api/status': async () => ({ mode: cfg.apiKey ? 'ai' : 'mock' }),
    'POST /api/ekstrak': async (req) => {
      const b = await badan(req);
      if (!barisSah(b.baris)) throw gagal(400, 'Isi CV tidak terbaca.');
      return pakaiAi(b) ? ekstrakAi(cfg, b.baris) : ekstrak(b.baris);
    },
    'POST /api/pekerjaan': async (req) => {
      const b = await badan(req);
      if (!cvSah(b.cv)) throw gagal(400, 'Data CV tidak lengkap.');
      if (!pakaiAi(b)) return rakitPekerjaan(b.cv);
      const { data, model } = await pekerjaanAi(cfg, b.cv);
      return { ...rakitPekerjaan(b.cv, data), model };
    },
    'POST /api/nilai': async (req) => {
      const b = await badan(req);
      const jenjang = b.jenjang ?? 1;
      if (!Number.isInteger(jenjang) || !JENJANG[jenjang]) throw gagal(400, 'Jenjang tidak dikenal.');
      if (!cvSah(b.cv) || !JABATAN.some((j) => j.id === b.jabatan)) throw gagal(400, 'Data CV atau jabatan tidak lengkap.');
      if (!pakaiAi(b)) return rakit(b.cv, b.jabatan, null, jenjang);
      const { data, model } = await nilaiAi(cfg, b.cv, b.jabatan, jenjang);
      return { ...rakit(b.cv, b.jabatan, data, jenjang), model };
    },
  };
  return async (req, res, next) => {
    const jalur = req.url.split('?')[0];
    if (!jalur.startsWith('/api/')) return next();
    const kirim = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(data));
    };
    const fn = rute[`${req.method} ${jalur}`];
    if (!fn) return kirim(404, { error: 'Alamat tidak ditemukan.' });
    try {
      return kirim(200, await fn(req));
    } catch (e) {
      if (e instanceof AiError) return kirim(502, { error: e.message, ai: true });
      if (e.status) return kirim(e.status, { error: e.message });
      console.error(e);
      return kirim(500, { error: 'Terjadi kesalahan di server.' });
    }
  };
}
