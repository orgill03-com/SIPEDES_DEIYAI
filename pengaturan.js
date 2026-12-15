/* Pengaturan website: nama, logo, latar, cadangan data. */
(function () {
  const { esc, $ } = UI;
  App.pages.pengaturan = {
    render(el) {
      const s = Store.db.settings;
      el.innerHTML = `<h1>Pengaturan Website</h1><div class="grid">
        <section class="card"><h3>Logo Kabupaten</h3>${App.foto("Unggah logo resmi dari Pemkab Deiyai", s.logo, "logo", true)}</section>
        <section class="card"><h3>Tampilan</h3><form class="form" id="f"><label class="penuh">Nama website<input name="nama" required value="${esc(s.nama)}"></label>
          <label class="penuh">Latar halaman<select name="latar"><option value="grid" ${s.latar === "grid" ? "selected" : ""}>Grid biru gelap</option><option value="putih" ${s.latar === "putih" ? "selected" : ""}>Putih</option></select></label>
          <div class="penuh"><button class="btn">Simpan</button></div></form></section>
        <section class="card lebar"><h3>Cadangan Data</h3><p>Foto distrik diganti di menu Data Distrik; foto kampung, kantor, dan kegiatan di halaman detail Kampung.</p>
          <div class="filter"><button class="btn" id="ekspor">Unduh cadangan (JSON)</button><label class="btn ghost">Pulihkan cadangan<input type="file" id="impor" accept=".json" hidden></label><button class="btn bahaya" id="reset">Kosongkan data</button></div></section></div>`;
      App.pasangFoto(el, (_, data) => Store.db.settings.logo = data);
      $("#f", el).onsubmit = e => {
        e.preventDefault();
        const d = new FormData(e.target);
        s.nama = d.get("nama").trim() || s.nama; s.latar = d.get("latar"); Store.save();
        UI.toast("Pengaturan tersimpan"); App.mulai();
      };
      $("#ekspor", el).onclick = () => UI.unduh("cadangan-sipedes.json", JSON.stringify(Store.db), "application/json");
      $("#impor", el).onchange = e => {
        const r = new FileReader();
        r.onload = () => {
          let d; try { d = JSON.parse(r.result); } catch (x) {}
          if (!confirm("Ganti seluruh data dengan isi cadangan?")) return;
          UI.toast(Store.ganti(d) ? "Data dipulihkan" : "File cadangan tidak valid"); App.mulai();
        };
        if (e.target.files[0]) r.readAsText(e.target.files[0]);
      };
      $("#reset", el).onclick = () => { if (confirm("Semua perubahan akan hilang. Lanjutkan?")) { Store.reset(); App.mulai(); } };
    }
  };
})();
