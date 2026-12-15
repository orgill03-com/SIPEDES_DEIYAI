/* Laporan: CSV (dibuka di Excel) dan PDF (lewat dialog cetak > Simpan sebagai PDF). */
(function () {
  const { $ } = UI;
  const rekapKampung = list => list.map(k => { const s = Store.statKampung(k.id); return [k.distrik, k.nama, k.kepala || "-", s.total, s.kk, s.l, s.p]; });
  const HK = ["Distrik", "Kampung", "Kepala Kampung", "Penduduk", "KK", "Laki-laki", "Perempuan"];
  function buat(jenis) {
    const K = Store.kampungSaya();
    if (jenis === "penduduk") return ["Laporan Penduduk", ["No. KK", "NIK", "Nama", "Jenis Kelamin", "Tempat Lahir", "Tanggal Lahir", "Pendidikan", "Pekerjaan", "Status Kawin", "Hubungan", "Kampung", "Alamat"],
      Store.pendudukSaya().map(p => [p.noKK, p.nik, p.nama, p.jk, p.tempatLahir, p.tglLahir, p.pendidikan, p.pekerjaan, p.kawin, p.hubungan, Store.namaKampung(p.kampungId), p.alamat])];
    if (jenis === "keluarga") return ["Laporan Keluarga", ["No. KK", "Kepala Keluarga", "Anggota", "Kampung"],
      App.keluargaRows(Store.pendudukSaya()).map(r => [r.noKK, r.kepala, r.anggota.length, Store.namaKampung(r.kampungId)])];
    if (jenis === "kampung") return ["Laporan per Kampung", HK, rekapKampung(K)];
    const dist = WILAYAH.filter(d => K.some(k => k.distrikId === d.id)).map(d => {
      const r = rekapKampung(K.filter(k => k.distrikId === d.id));
      const jml = i => r.reduce((a, x) => a + x[i], 0);
      return [d.nama, r.length, jml(3), jml(4), jml(5), jml(6)];
    });
    const HD = ["Distrik", "Kampung", "Penduduk", "KK", "Laki-laki", "Perempuan"];
    if (jenis === "distrik") return ["Laporan per Distrik", HD, dist];
    const total = [1, 2, 3, 4, 5].map(i => dist.reduce((a, x) => a + x[i], 0));
    return [Store.user().role === "kab" ? "Laporan Keseluruhan Kabupaten" : "Laporan Keseluruhan Distrik", HD, [...dist, ["TOTAL", ...total]]];
  }

  App.pages.laporan = {
    render(el) {
      el.innerHTML = `<h1>Laporan</h1><section class="card"><div class="filter no-print">
        <select id="jenis"><option value="penduduk">Laporan penduduk</option><option value="keluarga">Laporan keluarga</option><option value="kampung">Laporan per kampung</option><option value="distrik">Laporan per distrik</option><option value="semua">Laporan keseluruhan</option></select>
        <button class="btn" id="csv">Unduh CSV (Excel)</button><button class="btn ghost" id="pdf">Unduh / Cetak PDF</button></div><div id="isi" class="cetak"></div></section>`;
      let L;
      const tampil = () => {
        L = buat($("#jenis", el).value);
        $("#isi", el).innerHTML = `<h3>${L[0]} — Kabupaten Deiyai</h3><p>Dicetak ${new Date().toLocaleDateString("id-ID")}</p>` +
          UI.tabel(L[1].map((h, i) => ({ label: h, get: r => r[i] })), L[2]);
      };
      $("#jenis", el).onchange = tampil;
      $("#csv", el).onclick = () => UI.csv(L[0].toLowerCase().replace(/ /g, "-") + ".csv", L[1], L[2]);
      $("#pdf", el).onclick = () => window.print();
      tampil();
    }
  };
})();
