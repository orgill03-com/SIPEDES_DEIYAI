/* Sidebar, header, dan pencarian aplikasi. */
(function () {
  const { esc, $ } = UI;
  const semua = ["kab", "distrik", "petugas"], atas = ["kab", "distrik"];
  App.menu = [
    ["dashboard", "Dashboard Pimpinan", "▦", atas], ["kabupaten", "Data Kabupaten", "🏛", atas],
    ["distrik", "Data Distrik", "◫", atas], ["kampung", "Data Kampung", "⌂", semua],
    ["penduduk", "Data Penduduk", "👤", semua], ["keluarga", "Data Keluarga", "👪", semua],
    ["pendidikan", "Data Pendidikan", "🎓", semua], ["pekerjaan", "Data Pekerjaan", "💼", semua],
    ["kesehatan", "Data Kesehatan", "✚", semua], ["bansos", "Data Bantuan Sosial", "🎁", semua],
    ["infrastruktur", "Data Infrastruktur", "🛠", semua], ["peta", "Peta Wilayah", "🗺", semua],
    ["laporan", "Laporan", "📄", atas], ["admin", "Manajemen Admin", "🔑", ["kab"]],
    ["petugas", "Manajemen Petugas", "👥", atas], ["pengaturan", "Pengaturan Website", "⚙", ["kab"]]
  ];
  App.boleh = key => { const u = Store.user(), m = App.menu.find(x => x[0] === key); return !!(u && m && m[3].includes(u.role)); };
  App.logo = () => Store.db.settings.logo || "assets/logo-placeholder.svg";

  App.shell = function () {
    const u = Store.user(), s = Store.db.settings;
    $("#app").innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="brand"><img src="${esc(App.logo())}" alt="Logo"><div><b>${esc(s.nama)}</b><small>Kabupaten Deiyai · Papua Tengah</small></div></div>
        <nav>${App.menu.filter(m => App.boleh(m[0])).map(m => `<a href="#${m[0]}" data-menu="${m[0]}"><span>${m[2]}</span>${m[1]}</a>`).join("")}</nav>
      </aside>
      <div class="overlay" id="overlay"></div>
      <div class="main">
        <header>
          <button class="btn ghost" id="burger" aria-label="Menu">☰</button>
          <div class="cari"><input id="cari" type="search" placeholder="Cari menu, kampung, atau nama warga…" autocomplete="off"><div id="hasil" hidden></div></div>
          <div class="akun"><b>${esc(u.nama)}</b><small>${Store.ROLE[u.role]}</small></div>
          <button class="btn ghost" id="keluar">Keluar</button>
        </header>
        <main id="konten"></main>
      </div>`;
    const buka = v => { $("#sidebar").classList.toggle("buka", v); $("#overlay").classList.toggle("buka", v); };
    $("#burger").onclick = () => buka(true);
    $("#overlay").onclick = () => buka(false);
    $("#sidebar").onclick = e => { if (e.target.closest("a")) buka(false); };
    $("#keluar").onclick = () => { Store.logout(); location.href = "index.html"; };

    const input = $("#cari"), hasil = $("#hasil");
    input.oninput = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { hasil.hidden = true; return; }
      const r = [
        ...App.menu.filter(m => App.boleh(m[0]) && m[1].toLowerCase().includes(q)).map(m => [m[0], m[1], "Menu"]),
        ...Store.kampungSaya().filter(k => k.nama.toLowerCase().includes(q)).map(k => ["kampung/" + k.id, k.nama, "Kampung · " + k.distrik]),
        ...Store.pendudukSaya().filter(p => p.nama.toLowerCase().includes(q)).map(p => ["penduduk/" + encodeURIComponent(p.nama), p.nama, "Warga · " + Store.namaKampung(p.kampungId)])
      ].slice(0, 8);
      hasil.innerHTML = r.length ? r.map(x => `<a href="#${esc(x[0])}">${esc(x[1])}<small>${esc(x[2])}</small></a>`).join("") : "<p>Tidak ditemukan</p>";
      hasil.hidden = false;
    };
    hasil.onclick = () => { hasil.hidden = true; input.value = ""; };
  };
})();
