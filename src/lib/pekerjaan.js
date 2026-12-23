import { HASIL, daftarBukti } from './nilai.js';

// Kamus syarat: kunci -> [nama, kata yang dianggap bukti dalam mode mock].
const SKILL = {
  excel: ['Excel', /\b(excel|spreadsheets?|google sheets|pivot)\b/i],
  office: ['Pengolah dokumen', /\b(word|google docs|microsoft office|ms office)\b/i],
  crm: ['Aplikasi CRM', /\b(crm|salesforce|hubspot|zendesk)\b/i],
  hris: ['HRIS', /\bhris\b/i],
  komunikasi: ['Komunikasi', /\b(komunikasi|communication|mempresentasikan|presented|menjawab pertanyaan)\b/i],
  negosiasi: ['Negosiasi', /\b(negosiasi|negotiation|conflict resolution|mediated)\b/i],
  layanan: ['Standar layanan', /\b(service excellence|kepuasan|customer satisfaction)\b/i],
  pimpin: ['Kepemimpinan', /\b(kepemimpinan|leadership|led a team|memimpin|membimbing)\b/i],
  organisir: ['Pengarsipan dan ketelitian', /\b(mencatat|merapikan|administrasi|arsip|filing|prepared|rekap)\b/i],
  sql: ['SQL', /\bsql\b/i],
  python: ['Python', /\bpython\b/i],
  bi: ['Power BI atau Tableau', /\b(power bi|tableau|looker)\b/i],
  statistik: ['Statistik', /\b(statisti\w*|a\/b test\w*|eksperimen)\b/i],
  akuntansi: ['Dasar akuntansi', /\b(akuntansi|accounting|pajak|jurnal keuangan)\b/i],
  erp: ['Sistem ERP', /\b(sap|erp|odoo|accurate)\b/i],
  rekrut: ['Teknik rekrutmen', /\b(recruitment|rekrutmen|sourcing|competency based interview)\b/i],
  latih: ['Perancangan pelatihan', /\b(training design|instructional|desain pelatihan|training program|modul pelatihan)\b/i],
  kinerja: ['Manajemen kinerja', /\b(performance management|kpi|manajemen kinerja)\b/i],
  relasi: ['Hubungan karyawan', /\b(employee relations|hubungan industrial)\b/i],
  proyek: ['Manajemen proyek', /\b(project management|manajemen proyek|scrum|agile|jira)\b/i],
  digital: ['Pemasaran digital', /\b(digital marketing|google ads|seo|media sosial|social media)\b/i],
  konten: ['Pembuatan konten', /\b(copywriting|content writing|canva|penulisan konten)\b/i],
  ml: ['Machine learning', /\b(machine learning|pytorch|tensorflow|xgboost|scikit-learn)\b/i],
  llm: ['LLM dan RAG', /\b(llms?|rag|langchain|prompt engineering|pgvector)\b/i],
  docker: ['Docker', /\bdocker\b/i],
  cloud: ['Cloud', /\b(aws|gcp|azure|google cloud)\b/i],
  api: ['Pengembangan API', /\b(fastapi|rest api|django|flask|express)\b/i],
  pipeline: ['Airflow atau ETL', /\b(airflow|etl|dbt|spark|data pipelines?|pipeline data)\b/i],
  cicd: ['CI/CD', /\b(ci\/cd|github actions|gitlab ci|jenkins)\b/i],
  kube: ['Kubernetes', /\b(kubernetes|k8s)\b/i],
  gudang: ['Data warehouse', /\b(data ?warehouse|bigquery|snowflake|redshift)\b/i],
  produk: ['Riset pengguna', /\b(user research|riset pengguna|product discovery|figma)\b/i],
};
const KERJA = {
  layani: ['Melayani pelanggan langsung', /\b(melayani|nasabah|pelanggan|customers?)\b/i],
  keluhan: ['Menangani keluhan', /\b(keluhan|komplain|complaints?|disputes?)\b/i],
  puas: ['Menaikkan kepuasan pelanggan', /\b(kepuasan|satisfaction|nps|csat)\b/i],
  chat: ['Melayani lewat telepon atau chat', /\b(telepon|chat|phone|call cent(?:er|re))\b/i],
  catat: ['Mencatat dan merapikan data', /\b(mencatat|merapikan|input data|administrasi|rekap\w*|prepared .*data)\b/i],
  kasir: ['Menangani transaksi', /\b(kasir|cashier|transaksi|teller|pembayaran)\b/i],
  bimbing: ['Membimbing karyawan baru', /\b(membimbing|onboarding|mentor\w*|training program|pelatihan)\b/i],
  tim: ['Memimpin tim', /\b(led a team|memimpin|mengelola tim|supervis(?:e|ed|ing)|membimbing \d+)\b/i],
  sop: ['Membuat panduan atau SOP', /\b(panduan|sop|prosedur|redesigning|dokumentasi)\b/i],
  proses: ['Mempercepat proses kerja', /\b(lebih cepat|mengotomatiskan|reduced|menurunkan|turun dari|automat\w*)\b/i],
  jual: ['Mencapai target penjualan', /\b(target penjualan|sales target|closing|penjualan naik|konversi)\b/i],
  analisis: ['Menganalisis data', /\b(menganalisis|analy[sz]ed|pola|mengidentifikasi penyebab)\b/i],
  laporan: ['Menyusun laporan rutin', /\b(laporan|reports?|rekap\w*)\b/i],
  dashboard: ['Membangun dashboard', /\bdashboard\b/i],
  presentasi: ['Presentasi ke pimpinan atau tim lain', /\b(mempresentasikan|presented)\b/i],
  lintas: ['Bekerja lintas tim', /\b(coordinated|bersama tim|kepada tim|untuk tim|lintas tim|cross-functional)\b/i],
  stok: ['Mengelola data stok', /\b(stok|inventory|gudang|warehouse staff)\b/i],
  rekrut: ['Mewawancarai kandidat', /\b(interviewed|mewawancarai|recruitment|rekrutmen|time to hire)\b/i],
  program: ['Merancang program pelatihan', /\b(designed .*training|merancang .*pelatihan|training program)\b/i],
  sengketa: ['Menyelesaikan perselisihan kerja', /\b(mediated|labou?r union|serikat|perselisihan)\b/i],
  banyak: ['Mendukung banyak karyawan atau cabang', /\b(\d{3} (?:employees|karyawan)|branches|cabang|\d+ toko)\b/i],
  jadwal: ['Mengatur jadwal dan koordinasi', /\b(coordinated|mengoordinasi\w*|jadwal|scheduling)\b/i],
  uang: ['Mengolah data keuangan', /\b(keuangan|finance|anggaran|budget|invoice|faktur|kerugian)\b/i],
  query: ['Mengambil data dengan query', /\b(query|sql)\b/i],
  kampanye: ['Menjalankan kampanye', /\b(kampanye|campaign|iklan)\b/i],
  eksperimen: ['Menjalankan eksperimen', /\b(a\/b test\w*|eksperimen|experiment\w*)\b/i],
  model: ['Melatih model prediksi', /\b(melatih model|model (?:prediksi|rekomendasi|klasifikasi)|trained .*model)\b/i],
  rilis: ['Merilis sistem ke produksi', /\b(ke produksi|deployed|merilis)\b/i],
  alir: ['Membangun pipeline data', /\b(pipeline data|data pipelines?|airflow|etl)\b/i],
  ai: ['Membangun produk AI', /\b(chatbot|rag|llm|ai agents?)\b/i],
  layananKode: ['Membuat layanan backend', /\b(layanan python|fastapi|backend|rest api|microservices?)\b/i],
  skala: ['Menangani beban besar', /\b(juta permintaan|million requests|per hari|latensi|latency)\b/i],
  infra: ['Mengelola infrastruktur', /\b(kubernetes|terraform|infrastruktur|ci\/cd|server)\b/i],
  produk: ['Bekerja dengan tim produk', /\b(tim produk|product team|fitur|roadmap)\b/i],
};

const p = (nama, rumpun, skill, kerja) => ({ nama, rumpun, skill: skill.split(' '), kerja: kerja.split(' ') });
/** Tiap pekerjaan punya 5 syarat skill dan 5 syarat pengalaman. Ganti sesuai kebutuhan perusahaan. */
export const PEKERJAAN = [
  p('Customer Service', 'Layanan', 'komunikasi crm layanan office negosiasi', 'layani keluhan chat puas catat'),
  p('Supervisor Layanan', 'Layanan', 'pimpin layanan komunikasi crm excel', 'keluhan tim puas sop bimbing'),
  p('Customer Success Specialist', 'Layanan', 'crm komunikasi negosiasi layanan bi', 'layani puas keluhan presentasi lintas'),
  p('Quality Assurance Layanan', 'Layanan', 'layanan excel komunikasi kinerja organisir', 'keluhan puas sop laporan bimbing'),
  p('Staf Administrasi', 'Administrasi', 'excel office organisir komunikasi erp', 'catat laporan sop jadwal chat'),
  p('Admin Penjualan', 'Administrasi', 'excel crm komunikasi organisir erp', 'layani catat laporan jual kasir'),
  p('Admin Keuangan', 'Keuangan', 'excel akuntansi erp organisir office', 'uang catat laporan kasir proses'),
  p('Teller atau Kasir', 'Keuangan', 'komunikasi layanan excel organisir akuntansi', 'layani kasir keluhan catat uang'),
  p('Sekretaris', 'Administrasi', 'office komunikasi organisir excel negosiasi', 'jadwal catat laporan chat presentasi'),
  p('Sales Executive', 'Penjualan', 'negosiasi komunikasi crm layanan digital', 'layani jual keluhan presentasi chat'),
  p('Account Manager', 'Penjualan', 'negosiasi crm komunikasi proyek excel', 'layani puas jual presentasi lintas'),
  p('Digital Marketing Specialist', 'Pemasaran', 'digital konten bi statistik komunikasi', 'kampanye analisis laporan eksperimen lintas'),
  p('Trainer', 'SDM', 'latih komunikasi pimpin office layanan', 'bimbing program sop presentasi banyak'),
  p('Recruiter', 'SDM', 'rekrut komunikasi hris negosiasi excel', 'rekrut bimbing jadwal lintas proses'),
  p('HR Generalist', 'SDM', 'relasi rekrut hris kinerja excel', 'rekrut bimbing sengketa laporan banyak'),
  p('HR Business Partner', 'SDM', 'relasi kinerja pimpin komunikasi hris', 'tim sengketa presentasi banyak proses'),
  p('Learning & Development Specialist', 'SDM', 'latih kinerja komunikasi hris bi', 'program bimbing presentasi lintas laporan'),
  p('HR Analyst', 'SDM', 'excel hris bi sql statistik', 'laporan analisis dashboard presentasi rekrut'),
  p('Office Manager', 'Operasional', 'pimpin komunikasi excel negosiasi proyek', 'tim jadwal sop uang banyak'),
  p('Staf Operasional', 'Operasional', 'excel organisir komunikasi erp office', 'proses sop lintas catat stok'),
  p('Inventory Planner', 'Operasional', 'excel erp statistik bi organisir', 'stok analisis laporan proses lintas'),
  p('Project Coordinator', 'Operasional', 'proyek komunikasi excel pimpin office', 'jadwal lintas laporan presentasi tim'),
  p('Data Analyst', 'Data', 'sql excel bi statistik python', 'analisis query dashboard laporan presentasi'),
  p('Business Intelligence Analyst', 'Data', 'sql bi gudang excel komunikasi', 'dashboard query laporan banyak presentasi'),
  p('Business Analyst', 'Data', 'excel sql komunikasi proyek bi', 'analisis presentasi lintas proses laporan'),
  p('Product Analyst', 'Data', 'sql statistik bi python produk', 'eksperimen analisis dashboard produk presentasi'),
  p('Data Scientist', 'Data', 'python ml statistik sql bi', 'model eksperimen analisis presentasi produk'),
  p('Data Engineer', 'Data', 'python sql pipeline gudang cloud', 'alir query rilis skala proses'),
  p('ML Engineer', 'AI', 'python ml docker sql cloud', 'model rilis alir skala eksperimen'),
  p('AI Engineer', 'AI', 'python llm api docker cloud', 'ai rilis layananKode skala produk'),
  p('MLOps Engineer', 'AI', 'docker kube cicd cloud python', 'rilis infra alir skala model'),
  p('Backend Engineer', 'Teknologi', 'python api sql docker cicd', 'layananKode rilis skala infra produk'),
  p('Product Manager', 'Produk', 'produk proyek statistik komunikasi sql', 'produk eksperimen presentasi lintas tim'),
];

const teks = (s, maks = 160) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, maks);
const arr = (x) => (Array.isArray(x) ? x : []);
const gabung = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} dan ${l.at(-1)}`);
export const DASAR = [['semua', 'Semua'], ['skill', 'Skill'], ['pengalaman', 'Pengalaman']];

function mock(bukti) {
  const cari = (jenis, kamus) => (k) => {
    const [nama, pola] = kamus[k];
    const boleh = jenis === 'skill' ? bukti : bukti.filter((b) => b.jenis === 'pengalaman' || b.jenis === 'jabatan');
    return { nama, jenis, bukti: boleh.filter((b) => pola.test(b.teks)).map((b) => b.id) };
  };
  return PEKERJAAN.map((k) => ({ nama: k.nama, rumpun: k.rumpun, syarat: [...k.skill.map(cari('skill', SKILL)), ...k.kerja.map(cari('pengalaman', KERJA))] }));
}

// Skill yang terbukti di pekerjaan bernilai penuh, yang hanya disebut 0,6. Pengalaman dengan hasil terukur penuh, tanpa angka 0,75.
function nilaiSyarat(jenis, bukti) {
  const kerja = bukti.filter((b) => b.jenis === 'pengalaman');
  if (!bukti.length) return 0;
  if (jenis === 'skill') return kerja.length ? 1 : 0.6;
  return kerja.some((b) => HASIL.test(b.teks)) ? 1 : 0.75;
}
const kecil = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

/** Rakit rekomendasi pekerjaan. Persen = rata-rata nilai syarat, dihitung di sini dan bukan oleh AI. */
export function rakitPekerjaan(cv, ai = null) {
  const daftar = daftarBukti(cv);
  const peta = new Map(daftar.map((b) => [b.id, b]));
  const kini = teks(cv.posisi?.teks || cv.pengalaman[0]?.jabatan).toLowerCase();
  const nama = new Set();
  const hasil = arr(ai ? ai.pekerjaan : mock(daftar)).map((k) => {
    const syarat = arr(k?.syarat).slice(0, 12).map((s) => {
      const jenis = s?.jenis === 'pengalaman' ? 'pengalaman' : 'skill';
      const bukti = [...new Set(arr(s?.bukti))].map((i) => peta.get(i))
        .filter((b) => b && (jenis === 'skill' || b.jenis === 'pengalaman' || b.jenis === 'jabatan'));
      // Contoh kerja lebih meyakinkan daripada sebutan, jadi tampil lebih dulu.
      bukti.sort((a, b) => (b.jenis === 'pengalaman') - (a.jenis === 'pengalaman'));
      return { nama: teks(s?.nama, 60), jenis, bukti, nilai: nilaiSyarat(jenis, bukti) };
    }).filter((s) => s.nama);
    const persen = Object.fromEntries(DASAR.map(([d]) => {
      const l = syarat.filter((s) => d === 'semua' || s.jenis === d);
      return [d, l.length ? Math.round((100 * l.reduce((n, s) => n + s.nilai, 0)) / l.length) : 0];
    }));
    const ada = (j) => syarat.filter((s) => s.jenis === j && s.bukti.length).slice(0, 2).map((s) => kecil(s.nama));
    const alasan = teks(k?.alasan, 220) || [
      ada('pengalaman').length && `Pernah ${gabung(ada('pengalaman'))}.`,
      ada('skill').length && `Skill ${gabung(syarat.filter((s) => s.jenis === 'skill' && s.bukti.length).slice(0, 2).map((s) => s.nama))} bisa langsung dipakai.`,
    ].filter(Boolean).join(' ');
    return { nama: teks(k?.nama, 60), rumpun: teks(k?.rumpun, 30), syarat, persen, alasan };
  }).filter((k) => {
    // Pekerjaan yang sedang dijalani dan nama ganda tidak direkomendasikan.
    const n = k.nama.toLowerCase();
    if (!n || nama.has(n) || !k.syarat.length || kini.includes(n)) return false;
    nama.add(n);
    return k.persen.semua > 0;
  });
  return { mode: ai ? 'ai' : 'mock', pekerjaan: hasil };
}

/** Delapan pekerjaan teratas menurut dasar yang dipilih. */
export const teratas = (pekerjaan, dasar, n = 8) => pekerjaan.filter((k) => k.persen[dasar] > 0)
  .sort((a, b) => b.persen[dasar] - a.persen[dasar] || b.persen.semua - a.persen.semua || a.nama.localeCompare(b.nama)).slice(0, n);
export const cocok = (persen) => (persen >= 70 ? { nama: 'Sangat cocok', warna: 'hijau' } : persen >= 45 ? { nama: 'Cocok', warna: 'biru' } : { nama: 'Perlu persiapan', warna: 'oranye' });
