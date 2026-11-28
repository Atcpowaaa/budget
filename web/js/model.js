// Calculs du budget : reprend les formules du fichier Excel.
//   Réel (poste)     = Dépensé − Remboursé
//   Reste (poste)    = Prévu − Réel
//   Solde            = Solde précédent + Revenus réels − Dépenses réelles
//   Prévisionnel     = Solde précédent + (Revenus réels, ou prévus s'il n'y en a pas encore) − Dépenses prévues
//   Écart            = Prévisionnel − Solde
//   Solde en banque  = Solde + opérations « en attente » (les chèques en cours de l'Excel)
window.Model = (function () {
  const cfg = window.APP_CONFIG;
  const pad = n => String(n).padStart(2, "0");
  const sum = (list, f = t => t.amount) => list.reduce((s, x) => s + f(x), 0);

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  const monthKey = iso => iso.slice(0, 7);
  const currentMonth = () => monthKey(todayISO());

  function shiftMonth(key, delta) {
    let [y, m] = key.split("-").map(Number);
    m += delta;
    y += Math.floor((m - 1) / 12);
    m = (((m - 1) % 12) + 12) % 12 + 1;
    return `${y}-${pad(m)}`;
  }

  function monthLabel(key, short) {
    const [y, m] = key.split("-").map(Number);
    const s = new Date(y, m - 1, 1).toLocaleDateString(cfg.locale, short ? { month: "short" } : { month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function dayLabel(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const s = new Date(y, m - 1, d).toLocaleDateString(cfg.locale, { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  const category = id => cfg.categories.find(c => c.id === id) || { id, label: id, icon: "📦" };
  const source = id => cfg.incomeSources.find(s => s.id === id) || cfg.incomeSources[cfg.incomeSources.length - 1];

  // Le budget d'un mois sans budget = copie du mois précédent le plus proche (comme dupliquer l'onglet Excel).
  function buildMonth(key) {
    const months = Store.get().months;
    const keys = Object.keys(months).sort();
    const srcKey = keys.filter(k => k < key).pop() || keys[0];
    if (srcKey) {
      const src = months[srcKey];
      return { opening: null, income: { ...src.income }, postes: src.postes.map(p => ({ ...p })) };
    }
    return {
      opening: null,
      income: {},
      // Identifiants fixes : le même poste garde le même id d'un mois à l'autre.
      postes: cfg.defaultPostes.map((p, i) => ({ id: "d" + i, cat: p.cat, label: p.label, planned: 0 }))
    };
  }

  // Lecture seule (ne crée rien).
  const getMonth = key => Store.get().months[key] || buildMonth(key);

  // Crée et enregistre le mois s'il n'existe pas encore.
  function ensureMonth(key) {
    if (!Store.get().months[key]) {
      const m = buildMonth(key);
      Store.update(s => { s.months[key] = m; });
    }
    return Store.get().months[key];
  }

  const txOfMonth = key => Store.get().transactions.filter(t => t.date.startsWith(key));

  function line(id, label, planned, txs) {
    const spent = sum(txs.filter(t => t.kind === "expense"));
    const refunded = sum(txs.filter(t => t.kind === "refund"));
    const real = spent - refunded;
    return { id, label, planned, spent, refunded, real, rest: planned - real, count: txs.length };
  }

  function openingOf(key, memo) {
    const s = Store.get();
    const m = s.months[key];
    if (m && m.opening != null) return m.opening;
    const prevKey = Object.keys(s.months).filter(k => k < key).sort().pop();
    return prevKey ? summary(prevKey, memo).balance : 0;
  }

  function summary(key, memo = {}) {
    if (memo[key]) return memo[key];
    const month = getMonth(key);
    const txs = txOfMonth(key);
    const opening = openingOf(key, memo);
    const knownSource = id => cfg.incomeSources.some(s => s.id === id);

    const income = cfg.incomeSources.map(src => ({
      src,
      planned: month.income[src.id] || 0,
      real: sum(txs.filter(t => t.kind === "income" && (knownSource(t.source) ? t.source : "autre") === src.id))
    }));

    const categories = cfg.categories.map(cat => {
      const catTx = txs.filter(t => t.cat === cat.id && t.kind !== "income");
      const postes = month.postes
        .filter(p => p.cat === cat.id)
        .map(p => line(p.id, p.label, p.planned, catTx.filter(t => t.poste === p.id)));
      const orphans = catTx.filter(t => !postes.some(p => p.id === t.poste));
      if (orphans.length) postes.push(line(null, "Sans poste", 0, orphans));
      const total = line(cat.id, cat.label, sum(postes, p => p.planned), catTx);
      return { ...total, cat, postes };
    });

    const incomePlanned = sum(income, i => i.planned);
    const incomeReal = sum(income, i => i.real);
    const expensePlanned = sum(categories, c => c.planned);
    const expenseReal = sum(categories, c => c.real);
    const pendingNet = sum(txs.filter(t => t.pending), t => (t.kind === "expense" ? t.amount : -t.amount));
    const balance = opening + incomeReal - expenseReal;
    const forecast = opening + (incomeReal !== 0 ? incomeReal : incomePlanned) - expensePlanned;

    const result = {
      key, month, txs, opening, income, categories,
      incomePlanned, incomeReal, expensePlanned, expenseReal,
      pendingNet, pendingCount: txs.filter(t => t.pending).length,
      balance, forecast, gap: forecast - balance, bankBalance: balance + pendingNet,
      openingIsAuto: !(Store.get().months[key] && Store.get().months[key].opening != null)
    };
    memo[key] = result;
    return result;
  }

  // Revenus et dépenses réels sur les n derniers mois (pour les stats).
  function history(key, n) {
    const s = Store.get();
    const memo = {};
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const k = shiftMonth(key, -i);
      const exists = s.months[k] || s.transactions.some(t => t.date.startsWith(k));
      const r = exists ? summary(k, memo) : null;
      out.push({ key: k, income: r ? r.incomeReal : 0, expense: r ? r.expenseReal : 0, balance: r ? r.balance : null });
    }
    return out;
  }

  return {
    todayISO, monthKey, currentMonth, shiftMonth, monthLabel, dayLabel,
    category, source, getMonth, ensureMonth, txOfMonth, summary, history
  };
})();
