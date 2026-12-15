/* Data Kabupaten, Distrik, Kampung + manajemen foto. */
(function () {
  const { esc, $ } = UI;
  const bolehEditKampung = id => Store.user().role !== "petugas" && Store.bisaKampung(id);

  /* Kotak foto: pratinjau, unggah/ganti, hapus */
  function foto(label, src, kunci, boleh) {
    return `<figure class="foto">${src ? `<img src="${esc(src)}" alt="${esc(label)}">` : `<div class="tanpa">Belum ada foto</div>`}<figcaption>${esc(label)}</figcaption>
      ${boleh ? `<label class="btn kecil">Unggah / Ganti<input type="file" accept="image/png,image/jpeg,image/webp" data-unggah="${kunci}" hidden></label>${src ? ` <button class="btn kecil bahaya" data-hapusfoto="${kunci}">Hapus</button>` : ""}` : ""}</figure>`;
  }
  function pasangFoto(el, simpan) {
    el.querySelectorAll("[data-unggah]").forEach(i => i.onchange = () => UI.bacaGambar(i.files[0], data => { simpan(i.dataset.unggah, data); if (Store.save()) UI.toast("Gambar tersimpan"); App.render(); }));
    el.querySelectorAll("[data-hapusfoto]").forEach(b => b.onclick = () => { if (!confirm("Hapus gambar ini?")) return; simpan(b.dataset.hapusfoto, ""); Store.save(); App.render(); });
  }
  App.foto = foto; App.pasangFoto = pasangFoto;

  App.pages.kabupaten = {
    render(el) {
      const P = Store.pendudukSaya(), K = Store.kampungSaya();
      el.innerHTML = `<h1>Data Kabupaten</h1><div class="stats">
        ${App.kartu("Provinsi", "Papua Tengah", "")}${App.kartu("Distrik", new Set(K.map(k => k.distrikId)).size, "dalam cakupan Anda")}
        ${App.kartu("Kampung", K.length, "dalam cakupan Anda")}${App.kartu("Warga tercatat", P.length, "jiwa")}</div>
        <section class="card"><h3>Kabupaten Deiyai</h3><p>Ibu kota: Tigi (pusat pemerintahan di Waghete). Kode wilayah: 94.08. Dibentuk dengan UU Nomor 55 Tahun 2008.</p>
        <p class="peringatan">Informasi dan daftar wilayah dari sumber sekunder. Verifikasi ke Kemendagri/BPS/Pemkab sebelum dipakai resmi.</p></section>`;
    }
  };

  App.pages.distrik = {
    render(el) {
      const u = Store.user(), P = Store.pendudukSaya();
      const list = WILAYAH.filter(d => u.role === "kab" || d.id === u.distrikId);
      el.innerHTML = `<h1>Data Distrik</h1><div class="grid">${list.map(d => `<section class="card"><h3>Distrik ${esc(d.nama)}</h3>
        ${foto("Foto distrik", (Store.db.distrik[d.id] || {}).foto, d.id, u.role === "kab")}
        <p>Kode ${d.kode} · Ibu kota ${esc(d.ibukota)}<br>${d.kampung.length} kampung · ${P.filter(p => p.distrikId === d.id).length} warga tercatat</p>
        <details><summary>Daftar kampung</summary><div class="chips">${Store.kampungSaya().filter(k => k.distrikId === d.id).map(k => `<a href="#kampung/${k.id}">${esc(k.nama)}</a>`).join("")}</div></details></section>`).join("")}</div>`;
      pasangFoto(el, (id, data) => Store.db.distrik[id] = { foto: data });
    }
  };

  function detail(el, id) {
    const k = Store.kampungList().find(x => x.id === id);
    if (!k || !Store.bisaKampung(id)) { el.innerHTML = '<section class="card">Kampung tidak tersedia untuk akun Anda.</section>'; return; }
    const s = Store.statKampung(id), edit = bolehEditKampung(id);
    const baris = (j, v) => `<h4>${j}</h4><p>${v ? esc(v) : '<em class="belum">Belum diisi</em>'}</p>`;
    el.innerHTML = `<h1>Kampung ${esc(k.nama)}</h1><p class="sub">Distrik ${esc(k.distrik)} · <span class="tag">${k.terverifikasi ? "Terverifikasi" : "Belum diverifikasi"}</span></p>
      <p><a class="btn ghost" href="#kampung">← Daftar kampung</a> ${edit ? '<button class="btn" id="edit">Edit profil</button>' : ""}</p>
      <div class="stats">${App.kartu("Penduduk", s.total, "")}${App.kartu("Kepala Keluarga", s.kk, "")}${App.kartu("Laki-laki", s.l, "")}${App.kartu("Perempuan", s.p, "")}</div>
      <div class="grid">
        <section class="card">${foto("Foto kantor kampung", k.fotoKantor, "fotoKantor", edit)}</section>
        <section class="card">${foto("Foto kampung", k.foto, "foto", edit)}</section>
        <section class="card">${foto("Foto kegiatan", k.fotoKegiatan, "fotoKegiatan", edit)}</section>
        <section class="card lebar">${baris("Nama kepala kampung", k.kepala)}${baris("Profil", k.profil)}${baris("Sejarah", k.sejarah)}${baris("Fasilitas umum", k.fasilitas)}${baris("Informasi wilayah", k.info)}</section>
      </div>`;
    pasangFoto(el, (kunci, data) => Store.db.kampung[id][kunci] = data);
    if (edit) $("#edit", el).onclick = () => UI.form("Profil Kampung " + k.nama, [
      { n: "kepala", label: "Nama kepala kampung" }, { n: "profil", label: "Profil", type: "textarea" }, { n: "sejarah", label: "Sejarah", type: "textarea" },
      { n: "fasilitas", label: "Fasilitas umum", type: "textarea" }, { n: "info", label: "Informasi wilayah", type: "textarea" },
      { n: "status", label: "Status data wilayah", type: "select", req: true, opsi: [["0", "Belum diverifikasi"], ["1", "Terverifikasi"]] }
    ], Object.assign({ status: k.terverifikasi ? "1" : "0" }, k), d => {
      d.terverifikasi = d.status === "1"; delete d.status;
      Object.assign(Store.db.kampung[id], d); Store.save();
    });
  }

  App.pages.kampung = {
    render(el, param) {
      if (param) return detail(el, param);
      const K = Store.kampungSaya();
      el.innerHTML = `<h1>Data Kampung</h1><section class="card"><div class="filter"><input id="q" placeholder="Cari nama kampung">
        <select id="d"><option value="">Semua distrik</option>${WILAYAH.filter(d => K.some(k => k.distrikId === d.id)).map(d => `<option value="${d.id}">${d.nama}</option>`).join("")}</select></div><div id="hasilK"></div></section>`;
      const gambar = () => {
        const q = $("#q", el).value.toLowerCase(), d = $("#d", el).value;
        const r = K.filter(k => (!d || k.distrikId === d) && k.nama.toLowerCase().includes(q));
        $("#hasilK", el).innerHTML = UI.tabel([
          { label: "Kampung", get: k => k.nama }, { label: "Distrik", get: k => k.distrik }, { label: "Kepala", get: k => k.kepala || "-" },
          { label: "Penduduk", get: k => Store.statKampung(k.id).total }, { label: "KK", get: k => Store.statKampung(k.id).kk },
          { label: "Status", get: k => k.terverifikasi ? "Terverifikasi" : "Belum diverifikasi" }
        ], r, k => `<a class="btn kecil" href="#kampung/${k.id}">Detail</a>`);
      };
      $("#q", el).oninput = gambar; $("#d", el).onchange = gambar; gambar();
    }
  };
})();
