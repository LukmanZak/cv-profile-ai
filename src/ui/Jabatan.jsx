import { BIDANG, JABATAN, JENJANG, KOMPETENSI, syaratJenjang } from '../lib/kompetensi.js';

const WARNA = ['biru', 'oranye', 'hijau', 'ungu'];
const warna = (j) => WARNA[JABATAN.filter((x) => x.bidang === j.bidang).indexOf(j)];

export default function Jabatan({ pilih, setPilih, jenjang, setJenjang, sibuk, nilai }) {
  const jab = JABATAN.find((j) => j.id === pilih);
  return (
    <main className={`jabatan${sibuk ? ' sibuk' : ''}`}>
      <h1>{sibuk ? 'Mencocokkan bukti…' : 'Arah jabatannya ke mana?'}</h1>
      <div className="jenjang" role="radiogroup" aria-label="Jenjang">
        {JENJANG.map((j, i) => (
          <label key={j.nama} title={j.lingkup}>
            <input type="radio" name="jenjang" checked={jenjang === i} disabled={sibuk} onChange={() => setJenjang(i)} />{j.nama}
          </label>
        ))}
      </div>
      <div role="radiogroup" aria-label="Target jabatan">
        {BIDANG.map((bidang, b) => (
          <section key={bidang}><h2>{bidang}</h2><div className="kartu">
            {JABATAN.filter((j) => j.bidang === b).map((j) => (
              <label key={j.id} className={`${warna(j)}${pilih === j.id ? ' pilih' : ''}`}>
                <input type="radio" name="jabatan" checked={pilih === j.id} disabled={sibuk} onChange={() => setPilih(j.id)} />
                <b>{j.nama}</b>
                <span>{j.inti.map((id) => KOMPETENSI[id].nama).join(', ')}</span>
              </label>
            ))}
          </div></section>
        ))}
      </div>
      {jab && (
        <section className={`syarat ${warna(jab)}`} key={jab.id}>
          <h2>{jab.jenjang[jenjang]}</h2>
          <ul>
            {Object.entries(syaratJenjang(jab, jenjang)).map(([id, l], n) => (
              <li key={id} style={{ '--i': n }}>
                <span>{KOMPETENSI[id].nama}{jab.inti.includes(id) && <small className="inti">Inti</small>}</span>
                <em role="img" aria-label={`Level ${l} dari 5`}>{[1, 2, 3, 4, 5].map((x) => <i key={x} className={x <= l ? 'isi' : ''} />)}</em>
              </li>
            ))}
          </ul>
        </section>
      )}
      <button className="btn utama besar" disabled={!pilih || sibuk} onClick={nilai}>{sibuk ? 'Menilai…' : 'Mulai penilaian'}</button>
    </main>
  );
}
