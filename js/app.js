/* Router berbasis hash + penjaga hak akses. */
(function () {
  App.render = function () {
    const u = Store.user();
    if (!u) return location.replace("index.html");
    let [key, param] = location.hash.slice(1).split("/");
    if (!key || !App.boleh(key)) { key = u.role === "petugas" ? "kampung" : "dashboard"; param = ""; }
    UI.tutup();
    const lama = document.getElementById("konten");
    const el = lama.cloneNode(false); // buang event lama
    lama.replaceWith(el);
    try { param = param ? decodeURIComponent(param) : ""; } catch (e) { param = ""; }
    App.pages[key].render(el, param);
    document.querySelectorAll("[data-menu]").forEach(a => a.classList.toggle("aktif", a.dataset.menu === key));
    document.title = App.menu.find(m => m[0] === key)[1] + " · " + Store.db.settings.nama;
  };
  App.mulai = function () {
    if (!Store.user()) return location.replace("index.html");
    document.body.classList.toggle("putih", Store.db.settings.latar === "putih");
    App.shell();
    App.render();
  };
  addEventListener("hashchange", App.render);
  App.mulai();
})();
