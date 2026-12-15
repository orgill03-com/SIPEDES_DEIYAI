/* Manajemen Admin dan Petugas. */
(function () {
  const akun = (judul, roles) => ({
    render(el) {
      const u = Store.user(), kab = u.role === "kab";
      const rows = Store.db.users.filter(x => roles.includes(x.role) && (kab || x.distrikId === u.distrikId));
      const petugas = roles[0] === "petugas";
      el.innerHTML = `<h1>${judul}</h1><section class="card">${kab ? '<div class="filter"><button class="btn" id="tambah">+ Tambah Akun</button></div>' : '<p class="sub">Admin Distrik dapat memeriksa petugas di distriknya (hanya lihat).</p>'}
        ${UI.tabel([{ label: "Nama", get: x => x.nama }, { label: "Username", get: x => x.username }, { label: "Peran", get: x => Store.ROLE[x.role] },
          { label: "Distrik", get: x => x.distrikId ? Store.distrik(x.distrikId).nama : "-" }, { label: "Kampung", get: x => x.kampungId ? Store.namaKampung(x.kampungId) : "-" },
          ...(petugas ? [{ label: "Warga di kampung", get: x => Store.statKampung(x.kampungId).total }] : []),
          { label: "Status", get: x => x.aktif ? "Aktif" : "Nonaktif" }], rows,
          kab ? x => `<button class="btn kecil" data-edit="${x.id}">Edit</button>` + (x.id !== u.id ? ` <button class="btn kecil bahaya" data-del="${x.id}">Hapus</button>` : "") : null)}</section>`;
      if (!kab) return;
      const buka = row => UI.form(row ? "Edit Akun" : "Tambah Akun", [
        { n: "nama", label: "Nama", req: true }, { n: "username", label: "Username", req: true },
        { n: "password", label: "Kata sandi (min. 6)", type: "password", req: true, attr: 'minlength="6"' },
        { n: "role", label: "Peran", type: "select", req: true, opsi: roles.map(r => [r, Store.ROLE[r]]) },
        ...(petugas ? [] : [{ n: "distrikId", label: "Distrik (untuk Admin Distrik)", type: "select", opsi: WILAYAH.map(d => [d.id, d.nama]) }]),
        ...(petugas ? [{ n: "kampungId", label: "Kampung tugas", type: "select", req: true, opsi: Store.kampungList().map(k => [k.id, k.nama + " (" + k.distrik + ")"]) }] : []),
        { n: "status", label: "Status", type: "select", req: true, opsi: [["1", "Aktif"], ["0", "Nonaktif"]] }
      ], row ? Object.assign({}, row, { status: row.aktif ? "1" : "0" }) : { status: "1", role: roles[roles.length - 1] }, d => {
        if (Store.db.users.some(x => x.username === d.username && (!row || x.id !== row.id))) return "Username sudah dipakai.";
        d.aktif = d.status === "1"; delete d.status;
        if (row && row.id === u.id && (!d.aktif || d.role !== "kab")) return "Anda tidak dapat menonaktifkan atau menurunkan akun sendiri.";
        if (d.role === "distrik" && !d.distrikId) return "Pilih distrik.";
        if (d.role === "kab") d.distrikId = "";
        d.kampungId = d.role === "petugas" ? d.kampungId : "";
        if (d.role === "petugas") d.distrikId = d.kampungId.split("_")[0];
        if (row) Object.assign(row, d); else Store.db.users.push(Object.assign({ id: Store.uid() }, d));
        Store.save();
      });
      el.querySelector("#tambah").onclick = () => buka();
      el.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => buka(Store.db.users.find(x => x.id === b.dataset.edit)));
      el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
        if (!confirm("Hapus akun ini?")) return;
        Store.db.users = Store.db.users.filter(x => x.id !== b.dataset.del); Store.save(); App.render();
      });
    }
  });
  App.pages.admin = akun("Manajemen Admin", ["kab", "distrik"]);
  App.pages.petugas = akun("Manajemen Petugas", ["petugas"]);
})();
