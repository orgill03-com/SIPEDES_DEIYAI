/* Lapisan data (localStorage, localStorage) + pembatasan hak akses. */
(function () {
  const KEY = "sipedes_deiyai_v2";
  const OPSI = {
    jk: ["Laki-laki", "Perempuan"],
    pendidikan: ["Belum/Tidak Sekolah", "SD", "SMP", "SMA/SMK", "Diploma", "S1", "S2/S3"],
    pekerjaan: ["Petani", "Nelayan", "PNS", "Guru", "Tenaga Kesehatan", "Wiraswasta", "Pelajar/Mahasiswa", "Mengurus Rumah Tangga", "Belum Bekerja", "Lainnya"],
    kawin: ["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati"],
    hubungan: ["Kepala Keluarga", "Istri", "Suami", "Anak", "Orang Tua", "Famili Lain"]
  };
  const ROLE = { kab: "Admin Kabupaten", distrik: "Admin Distrik", petugas: "Petugas Kampung" };

  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const semuaKampung = () => WILAYAH.flatMap(d => d.kampung.map(n => ({ id: d.id + "_" + slug(n), nama: n, distrikId: d.id })));

  function seed() {
    const kampung = {};
    semuaKampung().forEach(k => kampung[k.id] = { profil: "", sejarah: "", kepala: "", fasilitas: "", info: "", foto: "", fotoKantor: "", fotoKegiatan: "", terverifikasi: false });
    return {
      penduduk: [], kampung, distrik: {},
      bansos: [], kesehatan: [], infra: [],
      users: [
        { id: "u1", username: "admin", password: "admin123", nama: "Admin Kabupaten", role: "kab", distrikId: "", kampungId: "", aktif: true },
        { id: "u2", username: "distrik", password: "distrik123", nama: "Admin Distrik Tigi", role: "distrik", distrikId: "tigi", kampungId: "", aktif: true },
        { id: "u3", username: "petugas", password: "petugas123", nama: "Petugas Amago", role: "petugas", distrikId: "tigi", kampungId: "tigi_amago", aktif: true }
      ],
      settings: { nama: "SIPEDES DEIYAI", logo: "", latar: "grid" },
      geojson: null
    };
  }

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db) db = seed();

  let sesi = null;
  try { sesi = sessionStorage.getItem(KEY + "_sesi"); } catch (e) {}

  const S = {
    OPSI, ROLE, uid,
    get db() { return db; },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
      catch (e) {
        alert("Penyimpanan browser penuh atau diblokir. Perubahan tidak tersimpan. Gunakan gambar lebih kecil.");
        try { db = JSON.parse(localStorage.getItem(KEY)) || db; } catch (_) {}
        return false;
      }
    },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} db = seed(); S.save(); },
    ganti(baru) {
      if (!baru || !Array.isArray(baru.users) || !Array.isArray(baru.penduduk) || !baru.kampung || !baru.settings) return false;
      db = baru; return S.save();
    },

    login(u, p) {
      const user = db.users.find(x => x.username === u && x.password === p && x.aktif);
      if (!user) return false;
      sesi = user.id;
      try { sessionStorage.setItem(KEY + "_sesi", sesi); } catch (e) {}
      return true;
    },
    logout() { sesi = null; try { sessionStorage.removeItem(KEY + "_sesi"); } catch (e) {} },
    user() { return db.users.find(x => x.id === sesi && x.aktif) || null; },

    distrik: id => WILAYAH.find(d => d.id === id),
    kampungList() {
      return semuaKampung().map(k => Object.assign({}, k, db.kampung[k.id], { distrik: S.distrik(k.distrikId).nama }));
    },
    namaKampung(id) { const k = semuaKampung().find(x => x.id === id); return k ? k.nama : "-"; },
    /* Cakupan sesuai peran */
    bisaKampung(id) {
      const u = S.user(), k = semuaKampung().find(x => x.id === id);
      if (!u || !k) return false;
      return u.role === "kab" || (u.role === "distrik" && k.distrikId === u.distrikId) || (u.role === "petugas" && id === u.kampungId);
    },
    kampungSaya() { return S.kampungList().filter(k => S.bisaKampung(k.id)); },
    pendudukSaya() { return db.penduduk.filter(p => S.bisaKampung(p.kampungId)); },

    statKampung(id) {
      const p = db.penduduk.filter(x => x.kampungId === id);
      return { total: p.length, kk: new Set(p.map(x => x.noKK)).size, l: p.filter(x => x.jk === "Laki-laki").length, p: p.filter(x => x.jk === "Perempuan").length };
    },
    kekurangan(k) {
      const x = [];
      if (!S.statKampung(k.id).total) x.push("data penduduk");
      if (!k.kepala) x.push("kepala kampung");
      if (!k.profil) x.push("profil");
      if (!k.sejarah) x.push("sejarah");
      if (!k.fotoKantor) x.push("foto kantor");
      return x;
    }
  };
  window.Store = S;
  window.App = { pages: {} };
})();
