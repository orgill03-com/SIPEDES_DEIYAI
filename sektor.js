/* Kesehatan, Bantuan Sosial, Infrastruktur (data agregat per kampung). */
(function () {
  const angka = (n, label) => ({ n, label, type: "number", req: true, attr: 'min="0" step="1"' });
  const sektor = (judul, koleksi, fields) => ({
    render(el) {
      const u = Store.user(), ubah = u.role !== "distrik";
      const rows = Store.db[koleksi].filter(r => Store.bisaKampung(r.kampungId));
      const semua = [{ n: "kampungId", label: "Kampung", type: "select", req: true, opsi: Store.kampungSaya().map(k => [k.id, k.nama + " (" + k.distrik + ")"]) }, ...fields];
      el.innerHTML = `<h1>${judul}</h1><section class="card">${ubah ? '<div class="filter"><button class="btn" id="tambah">+ Tambah Data</button></div>' : ""}${UI.tabel(
        semua.map(f => ({ label: f.label, get: r => f.n === "kampungId" ? Store.namaKampung(r.kampungId) : r[f.n] })), rows,
        ubah ? r => `<button class="btn kecil" data-edit="${UI.esc(r.id)}">Edit</button>` + (u.role === "kab" ? ` <button class="btn kecil bahaya" data-del="${UI.esc(r.id)}">Hapus</button>` : "") : null)}</section>`;
      const buka = row => UI.form((row ? "Edit " : "Tambah ") + judul, semua, row || {}, d => {
        if (!Store.bisaKampung(d.kampungId)) return "Di luar kewenangan Anda.";
        if (row) Object.assign(row, d); else Store.db[koleksi].push(Object.assign({ id: Store.uid() }, d));
        Store.save();
      });
      const t = el.querySelector("#tambah"); if (t) t.onclick = () => buka();
      el.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => buka(rows.find(r => r.id === b.dataset.edit)));
      el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
        if (!confirm("Hapus data ini?")) return;
        Store.db[koleksi] = Store.db[koleksi].filter(r => r.id !== b.dataset.del); Store.save(); App.render();
      });
    }
  });
  App.pages.kesehatan = sektor("Data Kesehatan", "kesehatan", [angka("tahun", "Tahun"), angka("posyandu", "Posyandu"), angka("balita", "Balita"), angka("ibuHamil", "Ibu hamil"), angka("tenaga", "Tenaga kesehatan")]);
  App.pages.bansos = sektor("Data Bantuan Sosial", "bansos", [
    { n: "program", label: "Program", req: true }, angka("tahun", "Tahun"), angka("penerima", "Jumlah penerima"),
    { n: "status", label: "Status", type: "select", req: true, opsi: ["Direncanakan", "Disalurkan"] }]);
  App.pages.infrastruktur = sektor("Data Infrastruktur", "infra", [
    { n: "nama", label: "Nama", req: true }, { n: "jenis", label: "Jenis", type: "select", req: true, opsi: ["Jalan", "Jembatan", "Sekolah", "Kesehatan", "Ibadah", "Air Bersih", "Listrik", "Kantor", "Lainnya"] },
    { n: "kondisi", label: "Kondisi", type: "select", req: true, opsi: ["Baik", "Rusak Ringan", "Rusak Berat"] }]);
})();
