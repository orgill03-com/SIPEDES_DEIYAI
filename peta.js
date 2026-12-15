/* Peta interaktif. Batas HANYA digambar dari file GeoJSON resmi yang diunggah admin. */
(function () {
  const { esc, $ } = UI;
  const nama = p => p.nama || p.NAMOBJ || p.WADMKD || p.WADMKC || p.name || p.WADMKK || "Tanpa nama";

  const cincin = g => !g ? [] : g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : [];
  function valid(gj) {
    return gj && Array.isArray(gj.features) && gj.features.some(f => cincin(f.geometry).length) &&
      gj.features.every(f => cincin(f.geometry).every(r => r.every(c => Number.isFinite(c[0]) && Number.isFinite(c[1]))));
  }
  function gambar(gj) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    gj.features.forEach(f => cincin(f.geometry).forEach(r => r.forEach(([x, y]) => { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); })));
    const s = 960 / Math.max(c - a, d - b);
    const path = f => cincin(f.geometry).map(r => "M" + r.map(([x, y]) => ((x - a) * s + 20).toFixed(1) + "," + ((d - y) * s + 20).toFixed(1)).join("L") + "Z").join("");
    return `<svg class="peta" viewBox="0 0 ${(c - a) * s + 40} ${(d - b) * s + 40}">${gj.features.map((f, i) => `<path d="${path(f)}" fill-rule="evenodd" data-i="${i}" tabindex="0" data-tip="${esc(nama(f.properties || {}))}"/>`).join("")}</svg>`;
  }

  function info(d, k) {
    const P = Store.pendudukSaya();
    if (k) { const s = Store.statKampung(k.id); return `<h3>Kampung ${esc(k.nama)}</h3><p>Distrik ${esc(k.distrik)}<br>${s.total} warga · ${s.kk} KK</p><a class="btn kecil" href="#kampung/${k.id}">Buka profil</a>`; }
    return `<h3>Distrik ${esc(d.nama)}</h3><p>Ibu kota ${esc(d.ibukota)} · ${d.kampung.length} kampung<br>${P.filter(p => p.distrikId === d.id).length} warga dalam cakupan Anda</p>`;
  }

  App.pages.peta = {
    render(el) {
      const u = Store.user(), gj = Store.db.geojson, K = Store.kampungSaya();
      el.innerHTML = `<h1>Peta Wilayah</h1><div class="grid">
        <section class="card lebar">
          ${u.role === "kab" ? `<div class="filter"><label class="btn">Unggah GeoJSON batas resmi<input type="file" id="gj" accept=".geojson,.json" hidden></label>${gj ? '<button class="btn bahaya" id="hapusGj">Hapus peta</button>' : ""}</div>` : ""}
          ${gj ? gambar(gj) : `<p class="peringatan">Batas administrasi resmi <b>belum tersedia</b>, jadi peta batas tidak digambar (tidak boleh berdasarkan perkiraan). Minta file GeoJSON ke BIG (Ina-Geoportal), BPS, atau Pemkab Deiyai lalu unggah di sini. Daftar wilayah di bawah tetap bisa diklik.</p>`}
        </section>
        <section class="card"><h3>Wilayah</h3><div class="gulung">${WILAYAH.map(d => `<div><button class="btn kecil" data-d="${d.id}">Distrik ${esc(d.nama)}</button><div class="chips">${K.filter(k => k.distrikId === d.id).map(k => `<button data-k="${k.id}">${esc(k.nama)}</button>`).join("")}</div></div>`).join("")}</div></section>
        <section class="card" id="info"><p class="kosong">Klik wilayah untuk melihat informasi.</p></section></div>`;
      el.onclick = e => {
        const t = e.target;
        if (t.dataset.d) $("#info", el).innerHTML = info(WILAYAH.find(d => d.id === t.dataset.d));
        if (t.dataset.k) $("#info", el).innerHTML = info(null, K.find(k => k.id === t.dataset.k));
        if (t.dataset.i !== undefined) {
          const p = gj.features[t.dataset.i].properties || {};
          $("#info", el).innerHTML = `<h3>${esc(nama(p))}</h3>` + Object.entries(p).slice(0, 12).map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join("");
        }
      };
      const f = $("#gj", el);
      if (f) f.onchange = () => {
        const r = new FileReader();
        r.onload = () => {
          let data; try { data = JSON.parse(r.result); } catch (e) { return UI.toast("File bukan JSON yang valid"); }
          if (!valid(data)) return UI.toast("GeoJSON harus berisi Polygon/MultiPolygon (koordinat lon/lat)");
          Store.db.geojson = data; if (Store.save()) UI.toast("Peta tersimpan"); App.render();
        };
        if (f.files[0]) r.readAsText(f.files[0]);
      };
      const h = $("#hapusGj", el);
      if (h) h.onclick = () => { if (confirm("Hapus data peta?")) { Store.db.geojson = null; Store.save(); App.render(); } };
    }
  };
})();
