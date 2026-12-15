/* Data Penduduk (formulir), Keluarga, Pendidikan, Pekerjaan. */
(function () {
  const { esc, $ } = UI;
  const O = Store.OPSI;

  function formulir(row) {
    const K = Store.kampungSaya();
    const dist = WILAYAH.filter(d => K.some(k => k.distrikId === d.id));
    const u = Store.user();
    const awal = row || (u.role === "petugas" ? { distrikId: u.distrikId, kampungId: u.kampungId } : {});
    const m = UI.form(row ? "Edit Penduduk" : "Tambah Penduduk", [
      { n: "noKK", label: "Nomor KK (16 digit, awali 00)", req: true, attr: 'inputmode="numeric" maxlength="16"' },
      { n: "nik", label: "NIK (16 digit, awali 00)", req: true, attr: 'inputmode="numeric" maxlength="16"' },
      { n: "nama", label: "Nama lengkap", req: true }, { n: "jk", label: "Jenis kelamin", type: "select", opsi: O.jk, req: true },
      { n: "tempatLahir", label: "Tempat lahir", req: true }, { n: "tglLahir", label: "Tanggal lahir", type: "date", req: true },
      { n: "pendidikan", label: "Pendidikan", type: "select", opsi: O.pendidikan, req: true },
      { n: "pekerjaan", label: "Pekerjaan", type: "select", opsi: O.pekerjaan, req: true },
      { n: "kawin", label: "Status perkawinan", type: "select", opsi: O.kawin, req: true },
      { n: "hubungan", label: "Hubungan dalam keluarga", type: "select", opsi: O.hubungan, req: true },
      { n: "distrikId", label: "Distrik", type: "select", opsi: dist.map(d => [d.id, d.nama]), req: true },
      { n: "kampungId", label: "Kampung", type: "select", opsi: K.map(k => [k.id, k.nama]), req: true },
      { n: "alamat", label: "Alamat", type: "textarea", req: true }
    ], awal, d => {
      if (!/^00\d{14}$/.test(d.nik) || !/^00\d{14}$/.test(d.noKK)) return "NIK dan No. KK harus 16 digit diawali 00. Nomor asli belum dapat disimpan.";
      if (!Store.bisaKampung(d.kampungId)) return "Anda tidak berwenang atas kampung tersebut.";
      if (!d.kampungId.startsWith(d.distrikId + "_")) return "Kampung tidak berada di distrik yang dipilih.";
      if (d.tglLahir > new Date().toISOString().slice(0, 10)) return "Tanggal lahir tidak boleh di masa depan.";
      const list = Store.db.penduduk;
      if (list.some(p => p.nik === d.nik && (!row || p.id !== row.id))) return "NIK sudah terdaftar.";
      if (list.some(p => p.noKK === d.noKK && p.kampungId !== d.kampungId && (!row || p.id !== row.id))) return "No. KK ini terdaftar di kampung lain.";
      d.verifikasi = "Menunggu";
      if (row) Object.assign(list.find(p => p.id === row.id), d);
      else list.push(Object.assign({ id: Store.uid() }, d));
      Store.save();
    });
    const sd = $('[name="distrikId"]', m), sk = $('[name="kampungId"]', m);
    const isi = () => {
      const pilih = sk.value;
      sk.innerHTML = '<option value="">— pilih —</option>' + K.filter(k => k.distrikId === sd.value).map(k => `<option value="${k.id}">${esc(k.nama)}</option>`).join("");
      sk.value = pilih;
    };
    sd.onchange = isi; isi();
  }

  const KOLOM = [
    { label: "NIK", get: p => p.nik }, { label: "Nama", get: p => p.nama }, { label: "L/P", get: p => p.jk[0] },
    { label: "Kampung", get: p => Store.namaKampung(p.kampungId) }, { label: "Pendidikan", get: p => p.pendidikan },
    { label: "Pekerjaan", get: p => p.pekerjaan }, { label: "Status", get: p => p.verifikasi }
  ];

  App.pages.penduduk = {
    render(el, param) {
      const u = Store.user();
      el.innerHTML = `<h1>Data Penduduk</h1><section class="card"><div class="filter"><input id="q" placeholder="Cari nama, NIK, atau No. KK" value="${esc(param || "")}"><button class="btn" id="tambah">+ Tambah Penduduk</button></div><div id="hasilP"></div></section>`;
      let hal = 0;
      const gambar = () => {
        const q = $("#q", el).value.toLowerCase();
        const r = Store.pendudukSaya().filter(p => (p.nama + " " + p.nik + " " + p.noKK).toLowerCase().includes(q));
        const n = Math.max(1, Math.ceil(r.length / 20)); hal = Math.min(hal, n - 1);
        $("#hasilP", el).innerHTML = UI.tabel(KOLOM, r.slice(hal * 20, hal * 20 + 20), p =>
          `<button class="btn kecil" data-edit="${p.id}">Edit</button>` +
          (u.role !== "petugas" && p.verifikasi !== "Terverifikasi" ? ` <button class="btn kecil ghost" data-cek="${p.id}">Verifikasi</button>` : "") +
          (u.role === "kab" ? ` <button class="btn kecil bahaya" data-del="${p.id}">Hapus</button>` : "")) +
          `<div class="halaman"><button class="btn kecil ghost" data-hal="-1" ${hal ? "" : "disabled"}>‹ Sebelumnya</button> ${hal + 1} / ${n} (${r.length} data) <button class="btn kecil ghost" data-hal="1" ${hal < n - 1 ? "" : "disabled"}>Berikutnya ›</button></div>`;
      };
      $("#q", el).oninput = () => { hal = 0; gambar(); };
      $("#tambah", el).onclick = () => formulir();
      $("#hasilP", el).onclick = e => {
        const d = e.target.dataset;
        if (d.hal) { hal += Number(d.hal); return gambar(); }
        const p = Store.db.penduduk.find(x => x.id === (d.edit || d.cek || d.del));
        if (!p || !Store.bisaKampung(p.kampungId)) return;
        if (d.edit) formulir(p);
        if (d.cek && u.role !== "petugas") { p.verifikasi = "Terverifikasi"; Store.save(); gambar(); }
        if (d.del && u.role === "kab" && confirm("Hapus data " + p.nama + "?")) { Store.db.penduduk.splice(Store.db.penduduk.indexOf(p), 1); Store.save(); gambar(); }
      };
      gambar();
    }
  };

  App.keluargaRows = list => {
    const map = {};
    list.forEach(p => (map[p.noKK] = map[p.noKK] || []).push(p));
    return Object.entries(map).map(([noKK, a]) => ({ noKK, anggota: a, kepala: (a.find(x => x.hubungan === "Kepala Keluarga") || {}).nama || "(belum ditentukan)", kampungId: a[0].kampungId }));
  };

  App.pages.keluarga = {
    render(el) {
      const rows = App.keluargaRows(Store.pendudukSaya());
      el.innerHTML = `<h1>Data Keluarga</h1><section class="card">${UI.tabel([
        { label: "No. KK", get: r => r.noKK }, { label: "Kepala Keluarga", get: r => r.kepala },
        { label: "Anggota", get: r => r.anggota.length }, { label: "Kampung", get: r => Store.namaKampung(r.kampungId) }
      ], rows, r => `<button class="btn kecil" data-kk="${r.noKK}">Lihat anggota</button>`)}</section>`;
      el.querySelectorAll("[data-kk]").forEach(b => b.onclick = () => {
        const r = rows.find(x => x.noKK === b.dataset.kk);
        UI.modal("KK " + r.noKK, UI.tabel([{ label: "Nama", get: p => p.nama }, { label: "Hubungan", get: p => p.hubungan }, { label: "Lahir", get: p => p.tglLahir }], r.anggota));
      });
    }
  };

  const rekap = (judul, key, opsi) => ({
    render(el) {
      const P = Store.pendudukSaya(), data = App.hitung(P, key, opsi);
      el.innerHTML = `<h1>${judul}</h1><div class="grid">${App.panel("Grafik", Charts.batang(data))}${App.panel("Komposisi", Charts.donat(data))}
        ${App.panel("Rekap", UI.tabel([{ label: "Kategori", get: r => r[0] }, { label: "Jumlah", get: r => r[1] }, { label: "Persen", get: r => P.length ? (r[1] / P.length * 100).toFixed(1) + "%" : "-" }], data), true)}</div>`;
    }
  });
  App.pages.pendidikan = rekap("Data Pendidikan", "pendidikan", O.pendidikan);
  App.pages.pekerjaan = rekap("Data Pekerjaan", "pekerjaan", O.pekerjaan);
})();
