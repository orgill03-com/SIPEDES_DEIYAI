/* Utilitas tampilan: escape, tabel, modal, formulir, unggah gambar, CSV. */
(function () {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, el = document) => el.querySelector(s);

  function toast(pesan) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = pesan;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2800);
  }

  /* kolom: [{label, get(row)}]  aksi: fn(row) -> HTML tombol */
  function tabel(kolom, rows, aksi) {
    if (!rows.length) return '<p class="kosong">Belum ada data.</p>';
    return '<div class="tabel-wrap"><table><thead><tr>' + kolom.map(k => `<th>${esc(k.label)}</th>`).join("") + (aksi ? "<th>Aksi</th>" : "") +
      "</tr></thead><tbody>" + rows.map(r => "<tr>" + kolom.map(k => `<td>${esc(k.get(r))}</td>`).join("") + (aksi ? `<td class="aksi">${aksi(r)}</td>` : "") + "</tr>").join("") + "</tbody></table></div>";
  }

  function modal(judul, html) {
    tutup();
    const m = document.createElement("div");
    m.className = "modal"; m.id = "modal";
    m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><div class="modal-head"><h3>${esc(judul)}</h3><button class="btn ghost" data-tutup aria-label="Tutup">✕</button></div>${html}</div>`;
    m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-tutup]")) tutup(); });
    document.body.appendChild(m);
    return m;
  }
  function tutup() { const m = document.getElementById("modal"); if (m) m.remove(); }

  /* fields: [{n,label,type,opsi:[[value,label]|string],req,attr}] ; onSave(data) -> pesan error atau kosong */
  function form(judul, fields, nilai, onSave) {
    const inp = f => {
      const v = nilai[f.n] ?? "", a = `name="${f.n}" ${f.req ? "required" : ""} ${f.attr || ""}`;
      if (f.type === "select") return `<select ${a}><option value="">— pilih —</option>` + f.opsi.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? "selected" : ""}>${esc(lab)}</option>`; }).join("") + "</select>";
      if (f.type === "textarea") return `<textarea ${a} rows="3">${esc(v)}</textarea>`;
      return `<input type="${f.type || "text"}" ${a} value="${esc(v)}">`;
    };
    const m = modal(judul, `<form class="form">${fields.map(f => `<label class="${f.type === "textarea" ? "penuh" : ""}">${esc(f.label)}${f.req ? " *" : ""}${inp(f)}</label>`).join("")}<p class="galat penuh"></p><div class="penuh kanan"><button type="button" class="btn ghost" data-tutup>Batal</button> <button class="btn">Simpan</button></div></form>`);
    $("form", m).addEventListener("submit", e => {
      e.preventDefault();
      const data = {};
      new FormData(e.target).forEach((v, k) => data[k] = v.trim());
      const err = onSave(data);
      if (err) $(".galat", m).textContent = err;
      else { tutup(); toast("Data tersimpan"); App.render(); }
    });
    return m;
  }

  /* Perkecil gambar agar muat di localStorage */
  function bacaGambar(file, cb) {
    if (!file || !/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast("Pilih file PNG, JPG, atau WEBP");
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 700 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = img.width * s; c.height = img.height * s;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.75));
      };
      img.onerror = () => toast("Gambar tidak dapat dibaca");
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  function unduh(nama, isi, tipe) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([isi], { type: tipe }));
    a.download = nama;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function csv(nama, header, rows) {
    const sel = v => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;          // cegah formula injection
      if (/^\d{12,}$/.test(s)) return `"=""${s}"""`;    // NIK/KK tetap utuh di Excel
      return `"${s.replace(/"/g, '""')}"`;
    };
    unduh(nama, "﻿" + [header, ...rows].map(r => r.map(sel).join(";")).join("\r\n"), "text/csv;charset=utf-8");
  }

  window.UI = { esc, $, toast, tabel, modal, tutup, form, bacaGambar, unduh, csv };
})();
