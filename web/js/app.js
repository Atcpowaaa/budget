// Navigation, écrans et saisie (JavaScript vanilla, routage par #hash).
(function () {
  const cfg = window.APP_CONFIG;
  const M = window.Model;
  const C = window.Charts;
  const esc = C.esc;
  const $ = (sel, el = document) => el.querySelector(sel);

  const screenEl = $("#screen");
  const titleEl = $("#screen-title");
  const tabbarEl = $("#tabbar");
  const monthSwitchEl = $("#month-switch");
  const monthLabelEl = $("#month-label");
  const sheet = $("#sheet");
  const form = $("#tx-form");

  const ui = { tab: null, month: M.currentMonth(), filter: "all", open: new Set(), editing: null };

  const money = c => formatMoney(c);
  const signed = c => formatMoney(c, { signDisplay: "exceptZero" });
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

  // ---------- Petits éléments réutilisables ----------

  function posteLabel(t) {
    if (!t.poste) return "";
    const p = M.getMonth(M.monthKey(t.date)).postes.find(x => x.id === t.poste);
    return p ? p.label : "";
  }

  function txRow(t) {
    const isIn = t.kind !== "expense";
    let icon, title, sub;
    if (t.kind === "income") {
      const src = M.source(t.source);
      icon = src.icon; title = t.note || src.label; sub = `Revenu · ${src.label}`;
    } else {
      const cat = M.category(t.cat);
      const pl = posteLabel(t);
      icon = cat.icon; title = t.note || pl || cat.label;
      sub = [cat.label, pl !== title ? pl : "", t.kind === "refund" ? "Remboursement" : ""].filter(Boolean).join(" · ");
    }
    return `
      <li>
        <button type="button" class="tx" data-edit="${t.id}">
          <span class="tx-icon" aria-hidden="true">${icon}</span>
          <span class="tx-main">
            <span class="tx-title">${esc(title)}</span>
            <span class="tx-sub">${esc(sub)}${t.pending ? ' <span class="badge">⏳ En attente</span>' : ""}</span>
          </span>
          <span class="tx-amount num ${isIn ? "is-in" : ""}">${isIn ? "+" : "−"}${money(t.amount)}</span>
        </button>
      </li>`;
  }

  const empty = (text, action) => `<div class="empty"><p>${text}</p>${action || ""}</div>`;

  // ---------- Écrans ----------

  const screens = {
    apercu() {
      const s = M.summary(ui.month);
      const cats = s.categories
        .filter(c => c.planned > 0 || c.real !== 0)
        .sort((a, b) => b.real - a.real)
        .slice(0, 5);
      const recent = [...s.txs].sort(byDateDesc).slice(0, 5);
      const noData = !s.txs.length && !s.expensePlanned && !s.incomePlanned;

      return `
        ${noData ? `<section class="card intro">
            <h2>Bienvenue 👋</h2>
            <p>Fixe ton budget du mois dans l'onglet <a href="#budget">Budget</a>, puis ajoute tes opérations avec le bouton <strong>+</strong>.</p>
            <p class="muted">Envie de voir l'appli remplie ? <a href="#reglages">Charge l'exemple</a> dans Réglages.</p>
          </section>` : ""}

        <section class="card hero">
          <div class="hero-label">Solde</div>
          <div class="hero-value num">${money(s.balance)}</div>
          ${s.pendingCount ? `<div class="hero-sub">En banque : <strong class="num">${money(s.bankBalance)}</strong> · ${s.pendingCount} en attente</div>` : ""}
        </section>

        <section class="kpis">
          <div class="kpi"><div class="kpi-label">Prévisionnel</div><div class="kpi-value num">${money(s.forecast)}</div></div>
          <div class="kpi"><div class="kpi-label">Écart</div><div class="kpi-value num">${signed(s.gap)}</div><div class="kpi-hint">prévu − solde</div></div>
          <div class="kpi"><div class="kpi-label">Mois précédent</div><div class="kpi-value num">${money(s.opening)}</div></div>
        </section>

        <section class="card">
          <h2>Ce mois-ci</h2>
          ${C.meter({ name: "💶 Revenus", real: s.incomeReal, planned: s.incomePlanned, kind: "income" })}
          ${C.meter({ name: "💸 Dépenses", real: s.expenseReal, planned: s.expensePlanned })}
        </section>

        <section class="card">
          <div class="card-head"><h2>Budgets</h2><a href="#budget">Tout voir</a></div>
          ${cats.length
            ? cats.map(c => C.meter({ name: `${c.cat.icon} ${esc(c.cat.label)}`, real: c.real, planned: c.planned })).join("")
            : empty("Aucun budget fixé pour ce mois.", `<a class="btn btn-secondary" href="#budget">Fixer mon budget</a>`)}
        </section>

        <section class="card">
          <div class="card-head"><h2>Dernières opérations</h2><a href="#operations">Tout voir</a></div>
          ${recent.length
            ? `<ul class="tx-list">${recent.map(txRow).join("")}</ul>`
            : empty("Aucune opération ce mois-ci. Touche <strong>+</strong> pour en ajouter une.")}
        </section>`;
    },

    operations() {
      const s = M.summary(ui.month);
      const filters = [["all", "Toutes"], ["expense", "Dépenses"], ["in", "Entrées"], ["pending", "En attente"]];
      const keep = t =>
        ui.filter === "all" ||
        (ui.filter === "expense" && t.kind === "expense") ||
        (ui.filter === "in" && t.kind !== "expense") ||
        (ui.filter === "pending" && t.pending);
      const txs = s.txs.filter(keep).sort(byDateDesc);
      const totalIn = s.txs.filter(t => t.kind !== "expense").reduce((a, t) => a + t.amount, 0);
      const totalOut = s.txs.filter(t => t.kind === "expense").reduce((a, t) => a + t.amount, 0);

      const days = [];
      txs.forEach(t => {
        let d = days[days.length - 1];
        if (!d || d.date !== t.date) days.push((d = { date: t.date, list: [] }));
        d.list.push(t);
      });

      return `
        <div class="chips" role="tablist" aria-label="Filtrer les opérations">
          ${filters.map(([id, label]) => `<button type="button" role="tab" class="chip" data-filter="${id}" aria-selected="${ui.filter === id}">${label}</button>`).join("")}
        </div>
        <section class="card totals-row">
          <div><div class="kpi-label">Entrées</div><div class="num is-in">+${money(totalIn)}</div></div>
          <div><div class="kpi-label">Sorties</div><div class="num">−${money(totalOut)}</div></div>
          <div><div class="kpi-label">Solde</div><div class="num">${money(s.balance)}</div></div>
        </section>
        ${days.length
          ? days.map(d => {
              const net = d.list.reduce((a, t) => a + (t.kind === "expense" ? -t.amount : t.amount), 0);
              return `
                <section class="day">
                  <h3 class="day-head"><span>${M.dayLabel(d.date)}</span><span class="num">${signed(net)}</span></h3>
                  <ul class="tx-list card">${d.list.map(txRow).join("")}</ul>
                </section>`;
            }).join("")
          : empty(ui.filter === "all" ? "Aucune opération ce mois-ci." : "Aucune opération pour ce filtre.")}`;
    },

    budget() {
      const s = M.summary(ui.month);

      const posteRow = p => `
        <div class="poste">
          <div class="poste-top">
            ${p.id
              ? `<input class="label-input" data-poste-label="${p.id}" value="${esc(p.label)}" aria-label="Nom du poste">
                 <input class="amount-input" inputmode="decimal" data-poste-planned="${p.id}" value="${amountToInput(p.planned)}" placeholder="0" aria-label="Prévu pour ${esc(p.label)}">
                 <button type="button" class="icon-btn small" data-del-poste="${p.id}" aria-label="Supprimer le poste ${esc(p.label)}">✕</button>`
              : `<span class="label-input muted">Sans poste</span>`}
          </div>
          <div class="poste-figs num">
            Réel ${money(p.real)}${p.refunded ? ` <span class="muted">(${money(p.spent)} − ${money(p.refunded)} remb.)</span>` : ""}
            · <span class="${p.rest < 0 ? "status-critical" : ""}">${p.rest < 0 ? "⚠ " : ""}Reste ${money(p.rest)}</span>
          </div>
        </div>`;

      return `
        <section class="card">
          <h2>Solde du mois précédent</h2>
          <label class="check">
            <input type="checkbox" data-opening-auto ${s.openingIsAuto ? "checked" : ""}>
            <span>Report automatique du mois précédent</span>
          </label>
          ${s.openingIsAuto
            ? `<p class="big-figure num">${money(s.opening)}</p>`
            : `<label class="field inline"><span>Montant de départ</span>
                 <input class="amount-input" inputmode="decimal" data-opening value="${amountToInput(s.opening)}" placeholder="0"></label>`}
        </section>

        <section class="card">
          <div class="card-head"><h2>Revenus</h2><span class="muted num">${money(s.incomeReal)} / ${money(s.incomePlanned)}</span></div>
          <div class="grid3 grid-head"><span></span><span>Prévu</span><span>Réel</span></div>
          ${s.income.map(i => `
            <div class="grid3">
              <span title="${esc(i.src.label)}">${i.src.icon} ${esc(i.src.label)}</span>
              <input class="amount-input" inputmode="decimal" data-income="${i.src.id}" value="${amountToInput(i.planned)}" placeholder="0" aria-label="Revenu prévu : ${esc(i.src.label)}">
              <span class="num">${money(i.real)}</span>
            </div>`).join("")}
          <div class="grid3 total"><span>Total</span><span class="num">${money(s.incomePlanned)}</span><span class="num">${money(s.incomeReal)}</span></div>
        </section>

        <section class="card">
          <div class="card-head"><h2>Dépenses</h2><span class="muted num">${money(s.expenseReal)} / ${money(s.expensePlanned)}</span></div>
          <p class="muted small">Touche une catégorie pour détailler ses postes et fixer les montants prévus.</p>
          ${s.categories.map(c => `
            <details class="cat" data-cat="${c.cat.id}" ${ui.open.has(c.cat.id) ? "open" : ""}>
              <summary>${C.meter({ name: `${c.cat.icon} ${esc(c.cat.label)}`, real: c.real, planned: c.planned, tip: false })}</summary>
              <div class="postes">
                ${c.postes.map(posteRow).join("") || `<p class="muted small">Aucun poste.</p>`}
                <button type="button" class="link-btn" data-add-poste="${c.cat.id}">+ Ajouter un poste</button>
              </div>
            </details>`).join("")}
        </section>

        <section class="card">
          <h2>Aperçu</h2>
          <dl class="summary-list num">
            <div><dt>Revenus</dt><dd>${money(s.incomeReal)} <span class="muted">/ ${money(s.incomePlanned)}</span></dd></div>
            <div><dt>Dépenses</dt><dd>${money(s.expenseReal)} <span class="muted">/ ${money(s.expensePlanned)}</span></dd></div>
            <div><dt>Prévisionnel</dt><dd>${money(s.forecast)}</dd></div>
            <div><dt>Solde</dt><dd>${money(s.balance)}</dd></div>
            <div><dt>Écart</dt><dd>${signed(s.gap)}</dd></div>
            ${s.pendingCount ? `<div><dt>Opérations en attente</dt><dd>${signed(s.pendingNet)}</dd></div>` : ""}
          </dl>
        </section>`;
    },

    stats() {
      const s = M.summary(ui.month);
      const rows = s.categories
        .filter(c => c.real || c.planned)
        .sort((a, b) => b.real - a.real || b.planned - a.planned)
        .map(c => ({ label: c.cat.label, icon: c.cat.icon, value: c.real, planned: c.planned }));
      const hist = M.history(ui.month, 6);
      const groups = hist.map(h => ({ label: M.monthLabel(h.key, true), title: M.monthLabel(h.key), values: [h.income, h.expense] }));
      const hasHist = hist.some(h => h.income || h.expense);

      return `
        <section class="card">
          <h2>Dépenses par catégorie</h2>
          ${rows.length ? C.rankedBars(rows) : empty("Pas encore de dépenses ni de budget ce mois-ci.")}
        </section>

        <section class="card">
          <h2>Revenus et dépenses · 6 mois</h2>
          ${hasHist ? C.columns(groups, [
              { name: "Revenus", color: "--series-1" },
              { name: "Dépenses", color: "--series-2" }
            ]) : empty("Pas encore d'historique.")}
          ${hasHist ? `
            <details class="table-view">
              <summary>Voir les chiffres</summary>
              <table>
                <thead><tr><th>Mois</th><th>Revenus</th><th>Dépenses</th><th>Solde</th></tr></thead>
                <tbody>${hist.map(h => `<tr><td>${M.monthLabel(h.key)}</td><td class="num">${money(h.income)}</td><td class="num">${money(h.expense)}</td><td class="num">${h.balance == null ? "—" : money(h.balance)}</td></tr>`).join("")}</tbody>
              </table>
            </details>` : ""}
        </section>`;
    },

    reglages() {
      return `
        <section class="card">
          <h2>Données d'exemple</h2>
          <p class="muted">Remplit 6 mois réalistes pour essayer l'appli. Remplace toutes tes données actuelles.</p>
          <button type="button" class="btn" data-action="demo">Charger l'exemple</button>
        </section>

        <section class="card">
          <h2>Sauvegarde</h2>
          <p class="muted">Tes données restent uniquement sur ce téléphone. Exporte-les de temps en temps.</p>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary" data-action="export-json">Exporter la sauvegarde</button>
            <button type="button" class="btn btn-secondary" data-action="export-csv">Exporter en CSV</button>
            <label class="btn btn-secondary">Importer une sauvegarde
              <input type="file" accept="application/json,.json" data-action="import" hidden>
            </label>
          </div>
        </section>

        <section class="card">
          <h2>Effacer</h2>
          <button type="button" class="btn btn-danger" data-action="reset">Tout effacer</button>
        </section>

        <section class="card muted">
          ${esc(cfg.appName)} · version <span id="app-version">—</span>
        </section>`;
    }
  };

  // ---------- Rendu & navigation ----------

  function render() {
    const tab = ui.tab;
    titleEl.textContent = tab.label;
    monthSwitchEl.hidden = !tab.monthly;
    $("#fab").hidden = !tab.monthly;
    monthLabelEl.textContent = M.monthLabel(ui.month);
    monthLabelEl.classList.toggle("is-current", ui.month === M.currentMonth());
    screenEl.innerHTML = screens[tab.id]();
    tabbarEl.innerHTML = cfg.tabs.map(t => `
      <button type="button" data-tab="${t.id}" ${t.id === tab.id ? 'aria-current="page"' : ""}>
        <span class="icon" aria-hidden="true">${t.icon}</span>${t.label}
      </button>`).join("");
    if (tab.id === "reglages") showVersion();
  }

  function route() {
    const id = location.hash.slice(1) || cfg.tabs[0].id;
    const tab = cfg.tabs.find(t => t.id === id) || cfg.tabs[0];
    const changed = ui.tab !== tab;
    ui.tab = tab;
    render();
    if (changed) screenEl.scrollTop = 0;
  }

  async function showVersion() {
    try {
      const v = await (await fetch("version.json", { cache: "no-store" })).json();
      const el = $("#app-version");
      if (el) el.textContent = v.version;
    } catch (e) { /* hors ligne */ }
  }

  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  // ---------- Saisie d'une opération ----------

  function fillSelect(select, options, value) {
    select.innerHTML = options.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("");
    if (value != null && options.some(o => o.value === value)) select.value = value;
  }

  function refreshPostes(selected) {
    const key = M.monthKey(form.date.value || M.todayISO());
    const postes = M.getMonth(key).postes.filter(p => p.cat === form.cat.value);
    fillSelect(form.poste, [{ value: "", label: "Sans poste" }, ...postes.map(p => ({ value: p.id, label: p.label }))], selected);
  }

  function refreshKind() {
    const kind = form.kind.value;
    form.querySelectorAll("[data-kinds]").forEach(el => { el.hidden = !el.dataset.kinds.split(" ").includes(kind); });
  }

  function openSheet(tx) {
    ui.editing = tx ? tx.id : null;
    $("#sheet-title").textContent = tx ? "Modifier l'opération" : "Nouvelle opération";
    $("[data-delete]", form).hidden = !tx;
    $("#form-error").textContent = "";

    const defDate = ui.month === M.currentMonth() ? M.todayISO() : `${ui.month}-01`;
    form.kind.value = tx ? tx.kind : "expense";
    form.amount.value = tx ? amountToInput(tx.amount) : "";
    form.date.value = tx ? tx.date : defDate;
    fillSelect(form.cat, cfg.categories.map(c => ({ value: c.id, label: `${c.icon} ${c.label}` })), tx && tx.cat ? tx.cat : cfg.categories[0].id);
    refreshPostes(tx ? tx.poste || "" : "");
    fillSelect(form.source, cfg.incomeSources.map(s => ({ value: s.id, label: `${s.icon} ${s.label}` })), tx && tx.source ? tx.source : cfg.incomeSources[0].id);
    form.note.value = tx ? tx.note || "" : "";
    form.pending.checked = !!(tx && tx.pending);
    refreshKind();

    sheet.showModal();
    if (!tx) form.amount.focus();
  }

  function closeSheet() {
    sheet.close();
    ui.editing = null;
  }

  form.addEventListener("change", e => {
    if (e.target.name === "kind") refreshKind();
    if (e.target.name === "cat" || e.target.name === "date") refreshPostes(form.poste.value);
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const amount = parseAmount(form.amount.value);
    const errorEl = $("#form-error");
    if (!amount || amount <= 0) { errorEl.textContent = "Indique un montant supérieur à 0."; form.amount.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date.value)) { errorEl.textContent = "Choisis une date."; form.date.focus(); return; }

    const kind = form.kind.value;
    const tx = {
      id: ui.editing || uid(),
      date: form.date.value,
      kind,
      amount: Math.abs(amount),
      cat: kind === "income" ? null : form.cat.value,
      poste: kind === "income" ? null : form.poste.value || null,
      source: kind === "income" ? form.source.value : null,
      note: form.note.value.trim(),
      pending: form.pending.checked
    };
    M.ensureMonth(M.monthKey(tx.date));
    const wasEditing = !!ui.editing;
    Store.update(s => {
      const i = s.transactions.findIndex(t => t.id === tx.id);
      if (i >= 0) s.transactions[i] = tx; else s.transactions.push(tx);
    });
    ui.month = M.monthKey(tx.date);
    closeSheet();
    render();
    toast(wasEditing ? "Opération modifiée" : "Opération ajoutée");
  });

  $("[data-delete]", form).addEventListener("click", () => {
    if (!ui.editing || !confirm("Supprimer cette opération ?")) return;
    const id = ui.editing;
    Store.update(s => { s.transactions = s.transactions.filter(t => t.id !== id); });
    closeSheet();
    render();
    toast("Opération supprimée");
  });

  $("[data-close]", form).addEventListener("click", closeSheet);
  sheet.addEventListener("click", e => { if (e.target === sheet) closeSheet(); }); // toucher le fond ferme

  // ---------- Actions ----------

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    const s = Store.get();
    const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const kinds = { expense: "Dépense", income: "Revenu", refund: "Remboursement" };
    const rows = [["Date", "Type", "Catégorie", "Poste", "Source", "Libellé", "Montant", "En attente"]];
    [...s.transactions].sort((a, b) => (a.date < b.date ? -1 : 1)).forEach(t => {
      const sign = t.kind === "expense" ? -1 : 1;
      rows.push([
        t.date, kinds[t.kind], t.cat ? M.category(t.cat).label : "", posteLabel(t),
        t.source ? M.source(t.source).label : "", t.note,
        ((sign * t.amount) / 100).toFixed(2).replace(".", ","), t.pending ? "oui" : ""
      ]);
    });
    download(`budget-${M.todayISO()}.csv`, "﻿" + rows.map(r => r.map(q).join(";")).join("\r\n"), "text/csv");
  }

  function setMonth(mutator) {
    const m = M.ensureMonth(ui.month);
    Store.update(() => mutator(m));
    render();
  }

  screenEl.addEventListener("click", e => {
    const el = e.target.closest("[data-edit],[data-filter],[data-add-poste],[data-del-poste],[data-action]");
    if (!el) return;

    if (el.dataset.edit) {
      openSheet(Store.get().transactions.find(t => t.id === el.dataset.edit));
    } else if (el.dataset.filter) {
      ui.filter = el.dataset.filter;
      render();
    } else if (el.dataset.addPoste) {
      const cat = el.dataset.addPoste;
      const id = uid();
      ui.open.add(cat);
      setMonth(m => m.postes.push({ id, cat, label: "Nouveau poste", planned: 0 }));
      const input = $(`[data-poste-label="${id}"]`);
      if (input) { input.focus(); input.select(); }
    } else if (el.dataset.delPoste) {
      const id = el.dataset.delPoste;
      const used = Store.get().transactions.some(t => t.poste === id && t.date.startsWith(ui.month));
      const msg = used
        ? "Supprimer ce poste ? Ses opérations de ce mois passeront en « Sans poste »."
        : "Supprimer ce poste pour ce mois ?";
      if (confirm(msg)) setMonth(m => { m.postes = m.postes.filter(p => p.id !== id); });
    } else if (el.dataset.action === "demo") {
      if (confirm("Charger l'exemple ? Toutes tes données actuelles seront remplacées.")) {
        loadDemo();
        ui.month = M.currentMonth();
        location.hash = "apercu";
        render();
        toast("Exemple chargé");
      }
    } else if (el.dataset.action === "export-json") {
      download(`budget-sauvegarde-${M.todayISO()}.json`, JSON.stringify(Store.get(), null, 2), "application/json");
    } else if (el.dataset.action === "export-csv") {
      exportCsv();
    } else if (el.dataset.action === "reset") {
      if (confirm("Tout effacer ? Cette action est définitive.")) {
        Store.reset();
        render();
        toast("Données effacées");
      }
    }
  });

  screenEl.addEventListener("change", e => {
    const el = e.target;
    const d = el.dataset;
    if (d.income) {
      setMonth(m => { m.income[d.income] = Math.max(0, parseAmount(el.value) || 0); });
    } else if (d.postePlanned) {
      setMonth(m => { const p = m.postes.find(x => x.id === d.postePlanned); if (p) p.planned = Math.max(0, parseAmount(el.value) || 0); });
    } else if (d.posteLabel) {
      const label = el.value.trim() || "Poste";
      setMonth(m => { const p = m.postes.find(x => x.id === d.posteLabel); if (p) p.label = label; });
    } else if ("opening" in d) {
      setMonth(m => { m.opening = parseAmount(el.value) || 0; });
    } else if ("openingAuto" in d) {
      const current = M.summary(ui.month).opening;
      setMonth(m => { m.opening = el.checked ? null : current; });
    } else if (d.action === "import" && el.files && el.files[0]) {
      el.files[0].text().then(text => {
        try {
          const data = JSON.parse(text);
          if (!confirm("Importer cette sauvegarde ? Tes données actuelles seront remplacées.")) return;
          Store.replace(data);
          render();
          toast("Sauvegarde importée");
        } catch (err) {
          alert("Ce fichier n'est pas une sauvegarde valide de l'appli.");
        }
      });
    }
  });

  // Mémorise les catégories ouvertes dans l'onglet Budget (l'événement toggle ne remonte pas : capture).
  screenEl.addEventListener("toggle", e => {
    const det = e.target;
    if (!det.matches || !det.matches("details.cat")) return;
    if (det.open) ui.open.add(det.dataset.cat); else ui.open.delete(det.dataset.cat);
  }, true);

  monthSwitchEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-month]");
    if (!btn) return;
    const delta = Number(btn.dataset.month);
    ui.month = delta === 0 ? M.currentMonth() : M.shiftMonth(ui.month, delta);
    render();
  });

  $("#fab").addEventListener("click", () => openSheet(null));

  tabbarEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-tab]");
    if (btn) location.hash = btn.dataset.tab;
  });

  window.addEventListener("hashchange", route);
  C.installTooltips();
  route();

  // Service worker : hors ligne + mise à jour automatique (web app iPhone).
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js");
  }
})();
