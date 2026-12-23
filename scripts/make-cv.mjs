// CV dummy. Semua nama, perusahaan, dan kontak adalah karangan.
import PDFDocument from 'pdfkit';
import { createWriteStream, mkdirSync } from 'node:fs';
import { once } from 'node:events';

const dir = new URL('../public/contoh/', import.meta.url);
mkdirSync(dir, { recursive: true });

async function buat(nama, gambar) {
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: 'CV dummy', CreationDate: new Date(0) } });
  const out = createWriteStream(new URL(nama, dir));
  doc.pipe(out);
  gambar(doc);
  doc.end();
  await once(out, 'finish');
}
const B = 'Helvetica-Bold';
const R = 'Helvetica';

// 1. Satu kolom, rapi
await buat('cv-rani-data-analyst.pdf', (d) => {
  const judul = (t) => {
    d.moveDown(0.9).font(B).fontSize(11.5).fillColor('#1d4f91').text(t.toUpperCase(), 48);
    d.moveTo(48, d.y + 1).lineTo(547, d.y + 1).lineWidth(0.7).stroke('#1d4f91');
    d.moveDown(0.4).font(R).fontSize(10).fillColor('#222');
  };
  const kerja = (jab, pt, tgl, poin) => {
    const y = d.y;
    d.font(B).fontSize(10.5).text(jab, 48, y);
    d.font(R).fontSize(9.5).text(tgl, 380, y, { width: 167, align: 'right' });
    d.font(R).fontSize(10).fillColor('#555').text(pt, 48, y + 14).fillColor('#222');
    d.moveDown(0.2);
    for (const p of poin) d.fontSize(10).text(`• ${p}`, 58, d.y, { width: 485, lineGap: 1.5 });
    d.moveDown(0.6);
  };
  d.font(B).fontSize(22).fillColor('#1d4f91').text('Rani Prameswari');
  d.font(R).fontSize(12).fillColor('#444').text('Junior Data Analyst');
  d.fontSize(9.5).text('rani.prameswari@example.com  |  0812-0000-1122  |  Bandung, Jawa Barat');
  judul('Ringkasan');
  d.font(R).fontSize(10).text('Analis data dengan pengalaman lima tahun di industri ritel. Terbiasa mengolah data penjualan dan menyajikannya kepada tim bisnis.', { lineGap: 1.5 });
  judul('Pengalaman Kerja');
  kerja('Junior Data Analyst', 'PT Nusantara Ritel Digital', 'Februari 2023 - Sekarang', [
    'Menganalisis data penjualan 120 toko dan menemukan pola stok yang menurunkan kerugian sebesar 14%',
    'Menulis query SQL untuk laporan mingguan dari data warehouse',
    'Membangun dashboard Power BI yang dipakai oleh 35 manajer toko',
    'Mempresentasikan temuan bulanan kepada tim pemasaran dan operasional',
  ]);
  kerja('Staf Administrasi Data', 'CV Mitra Pangan Sejahtera', 'Juli 2021 - Januari 2023', [
    'Merapikan data stok harian di Excel dengan rumus dan pivot table',
    'Mengotomatiskan rekap bulanan sehingga waktu kerja turun dari 2 hari menjadi 3 jam',
    'Mengidentifikasi penyebab selisih stok bersama tim gudang',
  ]);
  judul('Pendidikan');
  d.font(B).fontSize(10.5).text('S1 Statistika', 48);
  d.font(R).fontSize(10).text('Universitas Cendekia Bandung, 2017 - 2021');
  judul('Keahlian');
  d.text('SQL, Excel, Power BI, Python, Statistik Deskriptif, Google Sheets');
  judul('Sertifikasi');
  d.text('• Data Analytics Fundamentals, 2022', 58).text('• Visualisasi Data dengan Power BI, 2023');
  judul('Bahasa');
  d.text('Indonesia (penutur asli), Inggris (menengah)', 48);
});

// 1b. Satu kolom, teknis
await buat('cv-arga-ml-engineer.pdf', (d) => {
  const judul = (t) => d.moveDown(1).font(B).fontSize(12).fillColor('#5b2fc4').text(t, 48).moveDown(0.3).font(R).fontSize(10).fillColor('#222');
  const kerja = (jab, tgl, poin) => {
    d.font(B).fontSize(10.5).text(jab, 48).font(R).fontSize(9.5).fillColor('#666').text(tgl).fillColor('#222').moveDown(0.2);
    for (const p of poin) d.fontSize(10).text(`• ${p}`, 58, d.y, { width: 485, lineGap: 1.5 });
    d.moveDown(0.7);
  };
  d.rect(0, 0, 595, 10).fill('#8b5cf6');
  d.font(B).fontSize(22).fillColor('#222').text('Arga Mahendra', 48, 48);
  d.font(R).fontSize(12).fillColor('#5b2fc4').text('Machine Learning Engineer');
  d.fontSize(9.5).fillColor('#444').text('arga.mahendra@example.com  |  0813-0000-7788  |  Yogyakarta');
  judul('Ringkasan');
  d.text('Engineer dengan pengalaman lima tahun membawa model machine learning ke produksi di bidang e-commerce dan logistik.', { lineGap: 1.5 });
  judul('Pengalaman Kerja');
  kerja('Machine Learning Engineer, PT Pasar Kilat Digital', 'April 2023 - Sekarang', [
    'Membangun model rekomendasi dengan PyTorch yang menaikkan konversi sebesar 11%',
    'Merilis model ke produksi dengan Docker dan FastAPI untuk 2 juta permintaan per hari',
    'Membuat pipeline data harian di Airflow untuk 80 fitur model',
    'Membangun chatbot RAG untuk tim layanan dengan pgvector',
    'Menjalankan A/B testing bersama tim produk',
  ]);
  kerja('Data Scientist, PT Antar Cepat Nusantara', 'Agustus 2020 - Maret 2023', [
    'Melatih model prediksi waktu kirim dengan XGBoost, akurasi naik 9%',
    'Menulis layanan Python untuk perhitungan rute',
    'Mempresentasikan hasil eksperimen kepada tim operasional',
  ]);
  judul('Pendidikan');
  d.font(B).text('S1 Informatika').font(R).text('Universitas Merapi Yogyakarta, 2016 - 2020');
  judul('Keahlian');
  d.text('Python, PyTorch, XGBoost, SQL, Docker, FastAPI, Airflow, MLflow, AWS, GitHub Actions');
  judul('Sertifikasi');
  d.text('• Cloud Machine Learning Associate, 2024', 58);
  judul('Bahasa');
  d.text('Indonesia (penutur asli), Inggris (mahir)');
});

// 2. Dua kolom, bahasa Inggris
await buat('cv-dimas-hr-generalist.pdf', (d) => {
  d.rect(0, 0, 195, 842).fill('#17393f');
  const kiri = (t, isi) => {
    d.font(B).fontSize(11).fillColor('#ffd27a').text(t, 28, d.y, { width: 145 }).moveDown(0.3);
    d.font(R).fontSize(9.2).fillColor('#ffffff');
    for (const x of isi) d.text(x, 28, d.y, { width: 145 }).moveDown(0.25);
    d.moveDown(1.3);
  };
  d.y = 150;
  kiri('Contact', ['dimas.nugroho@example.com', '+62 813-0000-3344', 'Surabaya, Indonesia']);
  kiri('Skills', ['Recruitment', 'Employee Relations', 'Performance Management', 'Training Design', 'HRIS', 'Excel', 'Conflict Resolution']);
  kiri('Languages', ['Indonesian (native)', 'English (fluent)']);
  kiri('Certifications', ['Certified HR Professional, 2021', 'Competency Based Interview, 2020']);
  d.font(B).fontSize(23).fillColor('#17393f').text('Dimas Arya Nugroho', 222, 52, { width: 340 });
  d.font(R).fontSize(12.5).fillColor('#555').text('HR Generalist', 222);
  const kanan = (t) => d.moveDown(1).font(B).fontSize(12.5).fillColor('#17393f').text(t, 222, d.y, { width: 330 }).moveDown(0.35);
  const kerja = (jab, tgl, poin) => {
    d.font(B).fontSize(10.3).fillColor('#222').text(jab, 222, d.y, { width: 330 });
    d.font(R).fontSize(9.2).fillColor('#777').text(tgl, 222, d.y).moveDown(0.25);
    for (const p of poin) d.fontSize(9.7).fillColor('#222').text(`• ${p}`, 230, d.y, { width: 322, lineGap: 1.3 });
    d.moveDown(0.8);
  };
  kanan('Profile');
  d.font(R).fontSize(9.7).fillColor('#222').text('HR generalist with eight years of experience across recruitment, employee relations and learning programs in logistics and manufacturing.', 222, d.y, { width: 330, lineGap: 1.3 });
  kanan('Work Experience');
  kerja('HR Generalist, PT Samudra Logistik Utama', 'Mar 2020 - Present', [
    'Led a team of 4 HR officers supporting 650 employees in three branches',
    'Reduced average time to hire from 48 to 29 days by redesigning the recruitment process',
    'Designed a supervisor training program completed by 85 employees',
    'Handled employee relations cases and mediated disputes with the labour union',
    'Presented monthly workforce reports to the board of directors',
  ]);
  kerja('Recruitment Officer, PT Baja Karya Abadi', 'Jan 2018 - Feb 2020', [
    'Interviewed and selected candidates for 140 operator positions',
    'Coordinated onboarding with production and safety teams',
    'Prepared attendance and turnover data in Excel',
  ]);
  kanan('Education');
  d.font(B).fontSize(10.3).fillColor('#222').text('Bachelor of Psychology', 222);
  d.font(R).fontSize(9.7).text('Universitas Bahari Surabaya, 2013 - 2017', 222);
});

// 3. Bebas: paragraf, judul tidak baku, ada data pribadi
await buat('cv-sari-customer-service.pdf', (d) => {
  const j = (t) => d.moveDown(1).font('Times-Bold').fontSize(12).text(t).moveDown(0.2).font('Times-Roman').fontSize(11);
  d.font('Times-Bold').fontSize(17).text('SARI WULANDARI', { align: 'center' });
  d.font('Times-Roman').fontSize(11).text('Customer Service Senior', { align: 'center' }).moveDown();
  d.text('Tempat, tanggal lahir : Semarang, 14 Mei 1993').text('Agama : Islam').text('Status : Menikah');
  d.text('HP : 0857-0000-5566').text('Email : sari.wulandari@example.com');
  j('Tentang Saya');
  d.text('Saya orang yang sabar dan suka membantu orang lain. Sudah lama bekerja di bidang pelayanan dan ingin berkembang menjadi supervisor.', { lineGap: 2 });
  j('Riwayat Kerja');
  d.text('Tahun 2019 - sekarang saya bekerja sebagai Customer Service Senior di PT Bank Lentera Rakyat. Saya melayani sekitar 60 nasabah per hari dan menangani keluhan yang sulit. Skor kepuasan nasabah di cabang saya naik dari 78 menjadi 91. Saya juga membimbing 5 karyawan baru dan membuat panduan alur keluhan supaya penanganannya lebih cepat.', { lineGap: 2 }).moveDown(0.6);
  d.text('Tahun 2015 - 2019 saya bekerja sebagai Staf Layanan Pelanggan di Toko Elektronik Cahaya Baru. Tugas saya menjawab pertanyaan pelanggan lewat telepon dan chat. Kadang membantu kasir dan mencatat komplain di Excel.', { lineGap: 2 });
  j('Sekolah');
  d.text('D3 Komunikasi, Politeknik Widya Semarang, lulus 2015').text('SMA Negeri 21 Semarang, lulus 2012');
  j('Bisa Pakai');
  d.text('Excel, Word, aplikasi CRM, komunikasi, negosiasi');
  j('Pelatihan yang Pernah Diikuti');
  d.text('Service Excellence 2020').text('Dasar Kepemimpinan Tim 2022');
});
console.log('CV dummy dibuat di public/contoh/');
