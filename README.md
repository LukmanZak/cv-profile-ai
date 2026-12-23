# Profil CV

Mengubah CV PDF menjadi profil kompetensi. Alurnya: **Unggah → Periksa → Jabatan → Hasil**. Nilai baru keluar setelah hasil ekstraksi diperiksa.

## Menjalankan

```powershell
npm install
npm run dev
```

Buka http://localhost:5191. Perintah lain: `npm test`, `npm run build`, `npm run preview`, `npm run dummy` (membuat ulang CV contoh).

## Memakai AI

Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY`. Server memuat ulang sendiri, dan label di header berubah menjadi "AI aktif". Key hanya dibaca di server dan tidak dikirim ke browser.

| | Tanpa `.env` (mock) | Dengan `.env` (AI) |
|---|---|---|
| Ekstraksi | Aturan: judul bagian, pola tanggal, bullet | Gemini |
| Level kompetensi | Kata kunci, angka hasil, kata peran | Gemini, wajib menunjuk bukti di CV |
| Rencana, skill, potensi | Dari `src/lib/kompetensi.js` | Gemini |
| Skor | Dihitung di `src/lib/nilai.js` | Sama |

Di mode AI, email, telepon, dan data pribadi (tanggal lahir, agama, status) tidak dikirim. Nama ikut terkirim saat ekstraksi, tetapi tidak saat penilaian.

Jika model utama kena limit, tidak tersedia, atau terlalu lama, server mencoba `GEMINI_FALLBACK` satu per satu. Tanpa variabel itu, urutannya `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`. Model yang kena limit atau sibuk dilewati 1–2 menit. Key yang salah langsung berhenti. Model yang dipakai tertulis di bawah hasil.

## Isi

- `src/lib/tata.js`: menyusun teks PDF ke urutan baca, termasuk CV dua kolom.
- `src/lib/ekstrak.js`: ekstraksi berbasis aturan.
- `src/lib/kompetensi.js`: kompetensi, syarat jabatan, dan materi rekomendasi. **Ganti dengan standar perusahaanmu.**
- `src/lib/nilai.js`: level, skor, dan rekomendasi.
- `server/`: API lokal dan pemanggilan Gemini.

## Rekomendasi pekerjaan

Setelah langkah Periksa ada dua pilihan: **Analisis CV** untuk satu jabatan, atau **Rekomendasi pekerjaan** berbentuk mind map.

- Tiap pekerjaan punya 5 syarat skill dan 5 syarat pengalaman. Persen adalah rata-rata nilai syaratnya.
- Skill: 100% jika terbukti di pengalaman kerja, 60% jika hanya disebut. Pengalaman: 100% jika ada hasil terukur, 75% jika tidak.
- Mode mock memakai daftar di `src/lib/pekerjaan.js`. Mode AI menyusun pekerjaan dan syaratnya sendiri, tetapi persennya tetap dihitung oleh kode.

## Notes

Tombol **Notes** di kanan atas berisi checklist dokumen untuk melamar dan setelah diterima kerja, ditambah catatan bebas. Isinya hanya disimpan di browser ini dan tidak dikirim ke server. Daftarnya ada di `src/lib/dokumen.js`, disusun dari panduan umum ([Glints](https://glints.com/id/lowongan/persyaratan-lamaran-kerja/), [KitaLulus](https://www.kitalulus.com/blog/seputar-kerja/persyaratan-lamaran-kerja/), [Gadjian](https://www.gadjian.com/blog/2026/03/26/form-onboarding-karyawan-baru/)), jadi tetap ikuti syarat tiap perusahaan.

## Dasar syarat peran AI

Daftar kompetensi AI Engineer, ML Engineer, dan MLOps Engineer disusun dari ringkasan lowongan 2026. Angka level, tanda perilaku, dan skill per level adalah tafsiran, bukan dari sumber. Minta engineer senior meninjaunya.

- `src/lib/kompetensi.js`: kompetensi, jabatan, syarat untuk Junior, Mid, Senior, Lead, dan kompetensi inti
- `src/lib/tingkat.js`: tanda perilaku dan skill untuk level 1–5

Status "Siap" keluar jika skor minimal 85% dan semua kompetensi inti terpenuhi.

- [AI Engineer: analisis 3.449 lowongan](https://dev.to/gnana_6392e836fd500a957dc/ai-engineer-skills-companies-want-in-2026-3449-posting-analysis-5f9l) dan [1.000+ deskripsi kerja](https://alexeyondata.substack.com/p/what-1000-job-descriptions-reveal)
- [ML Engineer: analisis lowongan Axial Search](https://axialsearch.com/insights/ml-engineering-skills)
- [MLOps Engineer: skill utama](https://www.scaler.com/blog/mlops-engineer-skills-essential-technical-skills/) dan [panduan karier](https://hakia.com/careers/ml-ops-engineer)
- [Jenjang ML Engineer](https://www.kore1.com/ml-engineer-career-path-2026/) dan [contoh kerangka GitLab](https://handbook.gitlab.com/job-families/engineering/development/data-science/machine-learning)
- [Lead AI Engineer](https://www.acceler8talent.com/resources/what-is-a-lead-ai-engineer-career-guide/)
- [Senior MLOps Engineer](https://www.devopsschool.com/blog/senior-mlops-engineer-role-blueprint-responsibilities-skills-kpis-and-career-path/)
- [OWASP Top 10 untuk aplikasi LLM 2026](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters)
- [Perbedaan peran](https://www.kdnuggets.com/ml-engineer-ai-engineer-or-llm-engineer-which-role-actually-builds-what-in-2026)

## Batasan

- CV hasil scan atau foto belum bisa dibaca karena tidak punya teks.
- Level menunjukkan apa yang **tertulis di CV**, bukan kemampuan sebenarnya. Gunakan untuk bahan diskusi pengembangan, bukan untuk menerima atau menolak orang.
- CV dan hasilnya tidak disimpan (hanya Notes yang tersimpan). Gunakan Cetak untuk menyimpan hasil sebagai PDF.
- `dist` tidak bisa dibuka sebagai file statis karena butuh API. Gunakan `npm run preview`.
