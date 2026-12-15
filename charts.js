/* Grafik interaktif tanpa pustaka luar. data: [[label, nilai], ...] */
(function () {
  const WARNA = ["#1d5fd1", "#38bdf8", "#0b2a5b", "#7dd3fc", "#3b82f6", "#1e40af", "#93c5fd", "#0891b2", "#64748b", "#a5b4fc"];
  const { esc } = UI;

  function batang(data) {
    const max = Math.max(1, ...data.map(d => d[1]));
    return '<div class="bars">' + data.map(([l, v]) =>
      `<button class="bar-row" data-tip="${esc(l)}: ${v}"><span class="bar-label">${esc(l)}</span><span class="bar-track"><span class="bar-fill" style="width:${v / max * 100}%"></span></span><b>${v}</b></button>`).join("") + "</div>";
  }

  function donat(data) {
    const total = data.reduce((a, d) => a + d[1], 0);
    let off = 25;
    const seg = data.map(([l, v], i) => {
      const p = total ? v / total * 100 : 0;
      const s = `<circle r="15.915" cx="21" cy="21" fill="none" stroke="${WARNA[i % WARNA.length]}" stroke-width="7" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${off}" data-tip="${esc(l)}: ${v} (${p.toFixed(1)}%)"></circle>`;
      off = (off - p + 100) % 100;
      return s;
    }).join("");
    return `<div class="donut"><svg viewBox="0 0 42 42" role="img"><circle r="15.915" cx="21" cy="21" fill="none" stroke="#e5edf8" stroke-width="7"/>${seg}<text x="21" y="23" text-anchor="middle">${total}</text></svg><ul>` +
      data.map(([l, v], i) => `<li><i style="background:${WARNA[i % WARNA.length]}"></i>${esc(l)} <b>${v}</b></li>`).join("") + "</ul></div>";
  }

  const tip = document.createElement("div");
  tip.className = "tip"; tip.hidden = true;
  function pindah(e) {
    const t = e.target.closest && e.target.closest("[data-tip]");
    if (!t) { tip.hidden = true; return; }
    if (!tip.isConnected) document.body.appendChild(tip);
    tip.textContent = t.dataset.tip; tip.hidden = false;
    tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = e.clientY + 12 + "px";
  }
  document.addEventListener("mousemove", pindah);
  document.addEventListener("click", pindah);

  window.Charts = { batang, donat };
})();
