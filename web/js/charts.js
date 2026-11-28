// Graphiques en HTML/SVG, sans librairie.
// Règles : une seule teinte pour comparer des montants, couleurs de statut toujours accompagnées
// d'une icône + d'un texte, textes en couleurs de texte (jamais en couleur de série), infobulle au survol/toucher.
window.Charts = (function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = c => formatMoney(c);
  const compact = c => formatMoney(c, { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 });

  // Jauge réel / prévu. kind "expense" : dépasser = alerte ; kind "income" : dépasser = bien.
  function meter({ name, real, planned, kind = "expense", href, tip: withTip = true }) {
    const ratio = planned > 0 ? real / planned : real > 0 ? 1 : 0;
    const width = Math.max(0, Math.min(ratio, 1)) * 100;
    const over = kind === "expense" && real > planned;
    let foot;
    if (kind === "income") {
      foot = planned > 0 ? `${Math.round(ratio * 100)} % du prévu reçu` : "Aucun revenu prévu";
    } else if (over) {
      foot = planned > 0
        ? `<span class="status-critical">⚠ Dépassé de ${money(real - planned)}</span>`
        : `<span class="status-critical">⚠ Hors budget</span>`;
    } else {
      foot = `Reste ${money(planned - real)}`;
    }
    const tip = `${name}\nRéel : ${money(real)}\nPrévu : ${money(planned)}\n${kind === "expense" ? "Reste" : "Écart"} : ${money(planned - real)}`;
    const tag = href ? "a" : "div";
    return `
      <${tag} class="meter-row" ${href ? `href="${href}"` : ""} ${withTip ? `data-tip="${esc(tip)}"` : ""}>
        <div class="meter-head">
          <span class="meter-name">${name}</span>
          <span class="meter-fig num">${money(real)} <span class="muted">/ ${money(planned)}</span></span>
        </div>
        <div class="meter-track" role="img" aria-label="${esc(tip.replace(/\n/g, ", "))}">
          <div class="meter-fill ${over ? "is-over" : ""}" style="width:${width}%"></div>
        </div>
        <div class="meter-foot">${foot}</div>
      </${tag}>`;
  }

  // Barres horizontales classées (une seule teinte) + repère du prévu.
  function rankedBars(rows) {
    const max = Math.max(1, ...rows.map(r => Math.max(r.value, r.planned || 0)));
    return `
      <div class="legend">
        <span><i class="swatch" style="background:var(--series-1)"></i>Réel</span>
        <span><i class="tick-swatch"></i>Prévu</span>
      </div>
      <div class="bars">
        ${rows.map(r => {
          const tip = `${r.label}\nRéel : ${money(r.value)}\nPrévu : ${money(r.planned || 0)}`;
          return `
          <div class="bar-row" data-tip="${esc(tip)}">
            <div class="bar-label">${r.icon} ${esc(r.label)}</div>
            <div class="bar-track" role="img" aria-label="${esc(tip.replace(/\n/g, ", "))}">
              <div class="bar-fill" style="width:${(Math.max(0, r.value) / max) * 100}%"></div>
              ${r.planned ? `<div class="bar-tick" style="left:${(r.planned / max) * 100}%"></div>` : ""}
            </div>
            <div class="bar-value num">${money(r.value)}</div>
          </div>`;
        }).join("")}
      </div>`;
  }

  // Colonnes groupées (ex. revenus / dépenses par mois). Un seul axe.
  function columns(groups, series) {
    const W = 340, H = 190, L = 44, R = 6, T = 10, B = 24;
    const pw = W - L - R, ph = H - T - B;
    const rawMax = Math.max(1, ...groups.flatMap(g => g.values));
    const step = niceStep(rawMax / 2);
    const max = step * 2;
    const y = v => T + ph - (Math.max(0, v) / max) * ph;
    const gw = pw / groups.length;
    const bw = Math.max(4, Math.min(16, (gw - 10) / series.length - 2));

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(series.map(s => s.name).join(" et "))} par mois">`;
    for (let i = 0; i <= 2; i++) {
      const v = step * i, yy = y(v);
      svg += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="${i === 0 ? "axis" : "grid"}"/>`;
      svg += `<text x="${L - 6}" y="${yy + 4}" text-anchor="end" class="tick-label">${esc(compact(v))}</text>`;
    }
    groups.forEach((g, gi) => {
      const gx = L + gi * gw;
      const totalW = series.length * bw + (series.length - 1) * 2;
      let x = gx + (gw - totalW) / 2;
      g.values.forEach((v, si) => {
        const h = Math.max(0, (Math.max(0, v) / max) * ph);
        if (h > 0) svg += `<path d="${topRounded(x, T + ph - h, bw, h, 4)}" fill="var(${series[si].color})"/>`;
        x += bw + 2;
      });
      svg += `<text x="${gx + gw / 2}" y="${H - 6}" text-anchor="middle" class="tick-label">${esc(g.label)}</text>`;
      const tip = `${g.title}\n` + series.map((s, si) => `${s.name} : ${money(g.values[si])}`).join("\n");
      svg += `<rect x="${gx}" y="${T}" width="${gw}" height="${ph + B}" fill="transparent" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;

    const legend = `<div class="legend">${series.map(s => `<span><i class="swatch" style="background:var(${s.color})"></i>${esc(s.name)}</span>`).join("")}</div>`;
    return legend + svg;
  }

  function niceStep(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function topRounded(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  // Infobulle unique pour tous les éléments [data-tip] (survol à la souris, toucher sur mobile).
  function installTooltips() {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
    let current = null;

    function show(el, x, y) {
      current = el;
      tip.innerHTML = esc(el.dataset.tip).replace(/\n/g, "<br>").replace(/^([^<]*)/, "<strong>$1</strong>");
      tip.style.display = "block";
      const r = tip.getBoundingClientRect();
      const left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2));
      const top = y - r.height - 12 < 8 ? y + 16 : y - r.height - 12;
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    }
    const hide = () => { current = null; tip.style.display = "none"; };

    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const el = e.target.closest && e.target.closest("[data-tip]");
      if (el) show(el, e.clientX, e.clientY); else if (current) hide();
    });
    document.addEventListener("click", e => {
      const el = e.target.closest && e.target.closest("[data-tip]");
      if (el && el.tagName !== "A" && el !== current) show(el, e.clientX, e.clientY);
      else if (!el || el === current) hide();
    });
    document.addEventListener("scroll", hide, true);
  }

  return { meter, rankedBars, columns, installTooltips, esc };
})();
