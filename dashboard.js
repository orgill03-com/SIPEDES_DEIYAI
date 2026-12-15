/* Dashboard Pimpinan: statistik, grafik, ringkasan, analisis. */
(function () {
  const { esc, $ } = UI;
  const hitung = (arr, key, opsi) => opsi.map(o => [o, arr.filter(x => x[key] === o).length]);
  App.hitung = hitung;
  const kartu = (label, nilai, ket) => `<div class="stat"><small>${label}</small><b>${nilai}</b><span>${ket}</span></div>`;
  const panel = (judul, isi, lebar) => `<section class="card ${lebar ? "lebar" : ""}"><h3>${judul}</h3>${isi}</section>`;
  App.panel = panel; App.kartu = kartu;

  App.pages.dashboard = {
    render(el) {
      const K = Store.kampungSaya(), P = Store.pendudukSaya();
      const dist = WILAYAH.filter(d => K.some(k => k.distrikId === d.id));
      const kk = new Set(P.map(p => p.noKK)).size;
      const [l, pr] = hitung(P, "jk", Store.OPSI.jk).map(x => x[1]);
      const belum = K.filter(k => Store.kekurangan(k).length);
      const kosong = K.filter(k => !Store.statKampung(k.id).total);
      const perDist = dist.map(d => [d.nama, P.filter(p => p.distrikId === d.id).length]);
      const top = [...perDist].sort((a, b) => b[1] - a[1])[0] || ["-", 0];
      const bansos = Store.db.bansos.filter(b => Store.bisaKampung(b.kampungId));
      const program = [...new Set(bansos.map(b => b.program))].map(n => [n, bansos.filter(b => b.program === n).reduce((a, b) => a + Number(b.penerima), 0)]);
      const kosongDist = dist.map(d => [d.nama, kosong.filter(k => k.distrikId === d.id).length]).sort((a, b) => b[1] - a[1])[0] || ["-", 0];
      const menunggu = P.filter(p => p.verifikasi !== "Terverifikasi").length;

      el.innerHTML = `
        <h1>Dashboard Pimpinan</h1>
        <div class="stats">
          ${kartu("Total Penduduk", P.length, "jiwa")}${kartu("Total Keluarga", kk, "nomor KK unik")}
          ${kartu("Laki-laki", l, P.length ? (l / P.length * 100).toFixed(1) + "%" : "-")}${kartu("Perempuan", pr, P.length ? (pr / P.length * 100).toFixed(1) + "%" : "-")}
          ${kartu("Kampung", K.length, dist.length + " distrik")}${kartu("Belum Lengkap", belum.length, "kampung")}
        </div>
        <div class="grid">
          ${panel("Ringkasan Eksekutif", `<p>Tercatat <b>${P.length}</b> warga dalam <b>${kk}</b> keluarga pada <b>${K.length - kosong.length}</b> dari <b>${K.length}</b> kampung. ${belum.length} kampung masih perlu dilengkapi dan ${menunggu} data warga menunggu verifikasi.</p>`, true)}
          ${panel("Penduduk per Distrik", Charts.batang(perDist))}
          ${panel("Laki-laki dan Perempuan", Charts.donat([["Laki-laki", l], ["Perempuan", pr]]))}
          ${panel("Pendidikan", Charts.batang(hitung(P, "pendidikan", Store.OPSI.pendidikan)))}
          ${panel("Pekerjaan", Charts.batang(hitung(P, "pekerjaan", Store.OPSI.pekerjaan)))}
          ${panel("Penerima Bantuan Sosial", program.length ? Charts.donat(program) : '<p class="kosong">Belum ada data.</p>')}
          ${panel("Penduduk per Kampung", `<div class="gulung">${Charts.batang(K.map(k => [k.nama, Store.statKampung(k.id).total]))}</div>`)}
          ${panel("Kampung Belum Lengkap (" + belum.length + ")", `<div class="gulung"><ul class="daftar">${belum.map(k => `<li><a href="#kampung/${k.id}">${esc(k.nama)}</a><small>kurang: ${esc(Store.kekurangan(k).join(", "))}</small></li>`).join("") || "<li>Semua lengkap</li>"}</ul></div>`, true)}
          ${panel("Analisis Descriptive — apa yang terjadi?", `<p>Distrik dengan data warga terbanyak: <b>${esc(top[0])}</b> (${top[1]}). Rata-rata anggota per keluarga: <b>${kk ? (P.length / kk).toFixed(1) : 0}</b>.</p>`)}
          ${panel("Analisis Diagnostic — mengapa?", `<p>${kosong.length ? `${kosong.length} kampung belum memiliki data warga, terbanyak di <b>${esc(kosongDist[0])}</b> (${kosongDist[1]}). Perbandingan antardistrik belum adil selama pendataan belum merata. Penyebab di lapangan perlu dikonfirmasi petugas.` : "Semua kampung sudah memiliki data warga."}</p>`)}
          ${panel("Analisis Predictive — simulasi", `<p class="peringatan">Ini simulasi berdasarkan asumsi, <b>bukan fakta</b> dan bukan proyeksi resmi.</p>
            <label>Asumsi pertumbuhan per tahun: <b id="lr">2</b>%<input type="range" id="rate" min="0" max="5" step="0.5" value="2"></label><div id="prediksi"></div>`, true)}
        </div>`;
      const sim = () => {
        const r = Number($("#rate", el).value);
        $("#lr", el).textContent = r;
        $("#prediksi", el).innerHTML = Charts.batang([0, 1, 2, 3, 4, 5].map(i => ["Tahun +" + i, Math.round(P.length * Math.pow(1 + r / 100, i))]));
      };
      $("#rate", el).oninput = sim; sim();
    }
  };
})();
