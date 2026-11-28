// Persistance locale (localStorage) : aucune donnée ne quitte le téléphone.
// Les montants sont toujours stockés en centimes (entiers).
//
// Forme des données (version 2) :
// {
//   version: 2,
//   months: { "2026-11": { opening: null | centimes,   // solde précédent (null = report auto)
//                          income: { salaire: centimes, ... },   // revenus prévus
//                          postes: [{ id, cat, label, planned }] } },
//   transactions: [{ id, date: "2026-11-28", kind: "expense" | "income" | "refund",
//                    amount: centimes > 0, cat, poste, source, note, pending }]
// }
window.Store = (function () {
  const KEY = "budget.v1";
  const VERSION = 2;
  const empty = () => ({ version: VERSION, months: {}, transactions: [], settings: {} });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      const data = JSON.parse(raw);
      // Les versions < 2 ne contenaient que des données de test : on repart de zéro.
      if (!data || data.version !== VERSION) return empty();
      return { ...empty(), ...data };
    } catch (e) {
      return empty();
    }
  }

  let state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage plein ou bloqué */ }
  }

  return {
    get: () => state,
    update(fn) { fn(state); save(); },
    replace(data) {
      if (!data || data.version !== VERSION || !data.months || !Array.isArray(data.transactions)) {
        throw new Error("Fichier de sauvegarde invalide");
      }
      state = { ...empty(), ...data };
      save();
    },
    reset() { state = empty(); save(); },
    VERSION
  };
})();

window.uid = function () {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
};

window.formatMoney = function (cents, opts) {
  const c = window.APP_CONFIG;
  return new Intl.NumberFormat(c.locale, {
    style: "currency",
    currency: c.currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
    ...(opts || {})
  }).format(cents / 100);
};

// "12,5" / "12.50 €" / "1 200" -> centimes. Renvoie null si illisible.
window.parseAmount = function (text) {
  if (text == null) return null;
  const clean = String(text).replace(/[\s  €]/g, "").replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};

// Montant en centimes -> texte éditable ("12,5").
window.amountToInput = function (cents) {
  if (!cents) return "";
  return (cents / 100).toString().replace(".", ",");
};
