import { Fragment, useState } from 'react';
import Sumber from './Sumber.jsx';
import { useHitung } from './gerak.js';

const TAB = [['ringkasan', 'Ringkasan'], ['kompetensi', 'Kompetensi'], ['rencana', 'Rencana'], ['skill', 'Skill'], ['potensi', 'Potensi']];
const FASE = [['pendek', 'Jangka pendek', '0–3 bulan'], ['menengah', 'Jangka menengah', '3–12 bulan'], ['panjang', 'Jangka panjang', '1–3 tahun']];

function Cincin({ skor, label }) {
  const n = useHitung(skor);
  return (
    <div className="cincin" role="img" aria-label={`Kesiapan ${skor} persen, ${label}`}>
      <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" />{skor > 0 && <circle className="nilai" cx="60" cy="60" r="52" pathLength="100" style={{ "--s": skor }} />}</svg>
      <div><b>{n}<small>%</small></b><span>{label}</span></div>
    </div>
  );
}

const Level = ({ k }) => (
  <span className="level" role="img" aria-label={`Level ${k.level} dari target ${k.target}`} title={`Terlihat ${k.level}, target ${k.target}`}>
    {[1, 2, 3, 4, 5].map((x) => <i key={x} className={x <= k.level ? 'isi' : x <= k.target ? 'kurang' : ''} style={{ '--i': x }} />)}
  </span>
);

const Kosong = () => <p className="hampa">Tidak ada saran untuk bagian ini.</p>;

function Karier({ data }) {
  if (!data.isi.length) return <p className="hampa">Tanggal kerja tidak terbaca.</p>;
  const a = data.isi[0].a;
  const z = Math.max(...data.isi.map((x) => x.z));
  const p = (v) => `${(100 * (v - a)) / (z - a)}%`;
  const th = (b) => Math.floor((b - 1) / 12);
  return (
    <ol className="karier">
      {data.isi.map((x, i) => (
        <li key={x.id} title={`${x.perusahaan}, ${th(x.a + 1)}–${th(x.z)}`}>
          <span><b>{x.jabatan || 'Tanpa jabatan'}</b> <small>{th(x.a + 1)}–{th(x.z)}</small></span>
          <div><i style={{ left: p(x.a), width: `${(100 * (x.z - x.a)) / (z - a)}%`, '--i': i }} /></div>
        </li>
      ))}
    </ol>
  );
}

const Skills = ({ daftar, maks = daftar.length }) => (
  <span className="skills">{daftar.slice(0, maks).map((s) => <i key={s}>{s}</i>)}{daftar.length > maks && <small>+{daftar.length - maks}</small>}</span>
);
const persen = (n) => `${n}%`;

/** Tangga Junior sampai Lead. Klik satu jenjang untuk melihat skill yang masih dibutuhkan. */
function Tangga({ jalur, target }) {
  const [buka, setBuka] = useState(Math.min(target + 1, jalur.length - 1));
  return (
    <>
      <div className="jalur" role="tablist" aria-label="Jenjang karier">
        {jalur.map((j, i) => (
          <button key={j.nama} id={`j-${i}`} role="tab" aria-selected={buka === i} aria-controls={`jp-${i}`} className={i === target ? 'tujuan' : ''} style={{ '--i': i }} onClick={() => setBuka(i)}>
            <b>{j.nama}</b><small>{persen(j.skor)} siap{i === target && ', target'}</small>
          </button>
        ))}
      </div>
      {jalur.map((j, i) => {
        const kurang = j.kompetensi.filter((k) => k.gap);
        const cukup = j.kompetensi.filter((k) => !k.gap);
        return (
          <div key={j.nama} id={`jp-${i}`} role="tabpanel" aria-labelledby={`j-${i}`} className={`butuh${buka === i ? '' : ' tutup'}`}>
            <h2>{kurang.length ? `Skill menuju ${j.nama}` : `${j.nama}: semua terpenuhi`}<small>{j.lingkup}</small></h2>
            {kurang.map((k) => (
              <details key={k.id}>
                <summary>
                  <span><b>{k.nama}</b>{k.inti && <small className="inti">Inti</small>}{k.baru && <small className="baru">Baru</small>}</span>
                  <Level k={k} />
                  <Skills daftar={k.tahap.flatMap((t) => t.skill)} maks={3} />
                </summary>
                <dl>{k.tahap.map((t) => <Fragment key={t.level}><dt>Level {t.level}</dt><dd><Skills daftar={t.skill} /></dd></Fragment>)}<dt>Tanda tercapai</dt><dd>{k.perilaku}</dd><dt>Cara melatih</dt><dd>{k.latihan}</dd></dl>
              </details>
            ))}
            {cukup.length > 0 && <p className="cukup">{cukup.map((k) => <span key={k.id}>✓ {k.nama}</span>)}</p>}
          </div>
        );
      })}
    </>
  );
}

export default function Hasil({ hasil: h, cv, pdf, ganti }) {
  const [tab, setTab] = useState('ringkasan');
  const [bukti, setBukti] = useState(null);
  const kuat = h.kompetensi.filter((k) => k.level && !k.gap).sort((a, b) => b.level - a.level);
  const kejar = h.kompetensi.filter((k) => k.gap > 0);
  const panel = (id) => ({ role: 'tabpanel', id: `p-${id}`, 'aria-labelledby': `t-${id}`, className: `panel ${id}${tab === id ? '' : ' tutup'}` });

  return (
    <main className="hasil">
      <div className="kepala">
        <h1>{cv.nama.teks || 'Tanpa nama'}</h1>
        <button className="target" onClick={ganti} title="Ganti jabatan">{h.jabatan.nama}</button>
        <button className="btn" onClick={() => print()}>Cetak</button>
      </div>
      <nav role="tablist" aria-label="Hasil penilaian">
        {TAB.map(([id, l]) => <button key={id} id={`t-${id}`} role="tab" aria-controls={`p-${id}`} aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>)}
      </nav>

      <section {...panel('ringkasan')}>
        <div className="skor"><Cincin skor={h.skor} label={h.kesiapan} /></div>
        <div className="kuat"><h2>Kekuatan</h2>
          {kuat.length ? <ul>{kuat.slice(0, 4).map((k) => <li key={k.id}>{k.nama}</li>)}</ul> : <p className="hampa">Belum ada yang mencapai target.</p>}</div>
        <div className="kejar"><h2>Perlu dikejar</h2>
          {kejar.length ? <ul>{kejar.slice(0, 4).map((k) => <li key={k.id}><span>{k.nama}{k.inti && <small className="inti">Inti</small>}</span><b>+{k.gap}</b></li>)}</ul> : <p className="hampa">Semua target tercapai.</p>}</div>
        <div className="lebar"><h2>Perjalanan karier <small>{String(h.linimasa.tahun).replace('.', ',')} tahun</small></h2><Karier data={h.linimasa} /></div>
        {h.pertanyaan.length > 0 && <div className="tanya"><h2>Perlu ditanyakan</h2><ul>{h.pertanyaan.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
      </section>

      <section {...panel('kompetensi')}>
        <p className="legenda"><i className="isi" />Terlihat di CV <i className="kurang" />Menuju target</p>
        {h.kompetensi.map((k) => (
          <details key={k.id}>
            <summary><span><b>{k.nama}</b>{k.inti && <small className="inti">Inti</small>}</span><Level k={k} /><span className={k.gap ? 'status kurang' : 'status cukup'}>{k.gap ? `Kurang ${k.gap}` : '✓ Tercapai'}</span></summary>
            <p>{k.alasan}</p>
            {k.gap > 0 && <p><b>Level {k.berikut.level}:</b> {k.berikut.perilaku}</p>}
            {k.bukti.map((b) => (
              b.src.length
                ? <button key={b.id} className="bukti" title="Lihat di CV" onClick={() => setBukti(b)}>{b.teks}</button>
                : <span key={b.id} className="bukti">{b.teks}</span>
            ))}
          </details>
        ))}
        {h.luar.length > 0 && <div className="luar"><h2>Kelebihan di luar syarat</h2>{h.luar.map((k) => <span key={k.id}>{k.nama} <b>{k.level}</b></span>)}</div>}
      </section>

      <section {...panel('rencana')}>
        {FASE.map(([id, nama, waktu], n) => (
          <div key={id} className={`fase ${id}`} style={{ '--i': n }}>
            <h2>{nama}<small>{waktu}</small></h2>
            {h.rencana[id].length ? <ol>{h.rencana[id].map((r, i) => (
              <li key={i}><em>{r.kompetensi}</em><b>{r.judul}</b>{r.ukuran && <span>✓ {r.ukuran}</span>}</li>
            ))}</ol> : <Kosong />}
          </div>
        ))}
      </section>

      <section {...panel('skill')}>
        {h.skill.length ? h.skill.map((s, i) => (
          <div key={i} className={`skill ${s.prioritas === 'Tinggi' ? 'tinggi' : ''}`} style={{ '--i': i }}>
            <span className="prioritas">{s.prioritas === 'Tinggi' ? 'Prioritas' : 'Berikutnya'}</span>
            <b>{s.nama}</b><p>{s.cara}</p><em>{s.kompetensi}</em>
          </div>
        )) : <Kosong />}
      </section>

      <section {...panel('potensi')}>
        <Tangga jalur={h.jalur} target={h.jabatan.jenjang} />
        <h2 className="judul">Potensi yang menonjol</h2>
        <div className="menonjol">{h.potensi.length ? h.potensi.map((p, i) => <div key={i}><b>{p.judul}</b><p>{p.alasan}</p></div>) : <Kosong />}</div>
        <div className="lainnya"><h2>Jabatan lain yang mungkin</h2>
          {h.lainnya.map((j, i) => <div key={j.id}><span>{j.nama}</span><i><i style={{ width: `${j.skor}%`, '--i': i }} /></i><b>{j.skor}%</b></div>)}
        </div>
      </section>

      <p className="catatan">{h.mode === 'mock' ? 'Dinilai dengan aturan sederhana, bukan AI.' : `Dinilai oleh ${h.model}`}</p>
      {bukti && <Sumber bukti={bukti} pdf={pdf} tutup={() => setBukti(null)} />}
    </main>
  );
}
