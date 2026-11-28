// Données d'exemple : 6 mois réalistes construits sur les catégories et postes de l'Excel.
// Chargées depuis Réglages > « Charger l'exemple ». Remplacent les données existantes.
window.loadDemo = function () {
  const cfg = window.APP_CONFIG;
  const M = window.Model;
  const pad = n => String(n).padStart(2, "0");
  let seed = 42;
  const rnd = (min, max) => {
    seed = (seed * 16807) % 2147483647;
    return Math.round((min + ((seed - 1) / 2147483646) * (max - min)) * 100) / 100;
  };

  // Budget prévu par poste (en euros). Une fonction = montant qui dépend du mois.
  const plan = {
    "Virement compte épargne": 200,
    "Fonds d'urgence": 50,
    "Abonnements films/séries": 14,
    "Abonnements musique": 11,
    "Abonnement sport": 30,
    "Hobbies": 40,
    "Jeux d'argent": 0,
    "Pilates": 45,
    "Transfert compte commun": 600,
    "Courses": 350,
    "Impôts": 120,
    "Restaurants": 80,
    "Repas travail": 70,
    "Global": 100,
    "Noël": key => (/-(11|12)$/.test(key) ? 150 : 0),
    "Bourgogne": (key, i) => (i === 2 ? 300 : 0),
    "Kiné": 60,
    "Médecins": 30
  };

  const ids = {};
  cfg.defaultPostes.forEach((p, i) => { ids[p.label] = "d" + i; });
  const posteCat = label => cfg.defaultPostes.find(p => p.label === label).cat;

  const state = { version: 2, months: {}, transactions: [], settings: {} };
  const cur = M.currentMonth();
  const today = Number(M.todayISO().slice(8));

  for (let i = 5; i >= 0; i--) {
    const key = M.shiftMonth(cur, -i);
    const [y, m] = key.split("-").map(Number);
    const lastDay = i === 0 ? today : new Date(y, m, 0).getDate();

    state.months[key] = {
      opening: i === 5 ? 85000 : null,
      income: { salaire: 210000, primes: /-(06|12)$/.test(key) ? 30000 : 0 },
      postes: cfg.defaultPostes.map((p, idx) => {
        const v = plan[p.label];
        return { id: "d" + idx, cat: p.cat, label: p.label, planned: Math.round((typeof v === "function" ? v(key, i) : v || 0) * 100) };
      })
    };

    const add = (day, kind, euros, extra) => {
      if (day > lastDay) return;
      state.transactions.push({
        id: uid(), date: `${key}-${pad(day)}`, kind, amount: Math.round(euros * 100),
        cat: null, poste: null, source: null, note: "", pending: false, ...extra
      });
    };
    const on = (label, note) => ({ cat: posteCat(label), poste: ids[label], note: note || "" });

    add(1, "income", 2100, { source: "salaire", note: "Salaire" });
    if (/-(06|12)$/.test(key)) add(1, "income", 300, { source: "primes", note: "Prime" });
    add(2, "expense", 600, on("Transfert compte commun"));
    add(3, "expense", 200, on("Virement compte épargne"));
    add(5, "expense", 13.99, on("Abonnements films/séries", "Streaming vidéo"));
    add(5, "expense", 10.99, on("Abonnements musique", "Streaming musique"));
    add(6, "expense", 29.9, on("Abonnement sport", "Salle de sport"));
    add(9, "expense", 45, on("Pilates", "Cours de Pilates"));
    add(15, "expense", 120, on("Impôts", "Prélèvement à la source"));
    [4, 11, 18, 25].forEach(d => add(d, "expense", rnd(65, 115), on("Courses", "Supermarché")));
    [8, 21].forEach(d => add(d, "expense", rnd(22, 48), on("Restaurants", "Restaurant")));
    [7, 10, 14, 17, 23, 28].forEach(d => add(d, "expense", rnd(9, 14), on("Repas travail", "Déjeuner")));
    [12, 26].forEach(d => add(d, "expense", rnd(20, 70), on("Global", "Achats divers")));
    add(19, "expense", rnd(15, 40), on("Hobbies", "Matériel loisirs"));
    add(12, "expense", 60, on("Kiné", "Séance kiné"));
    add(20, "refund", 36, on("Kiné", "Remboursement Sécu"));
    add(16, "expense", 30, on("Médecins", "Médecin généraliste"));
    add(24, "refund", 21, on("Médecins", "Remboursement Sécu"));
    add(22, "expense", rnd(18, 35), { cat: "sorties", poste: null, note: "Cinéma" });
    if (/-(11|12)$/.test(key)) add(26, "expense", 85, on("Noël", "Cadeaux de Noël"));
    if (i === 2) add(13, "expense", 280, on("Bourgogne", "Week-end en Bourgogne"));
    if (i === 3) add(17, "expense", 140, { cat: "imprevus", poste: ids["Fonds d'urgence"], note: "Réparation vélo" });

    // Un chèque pas encore débité dans le mois en cours.
    if (i === 0) add(Math.max(1, lastDay - 1), "expense", 55, { ...on("Médecins", "Chèque ostéopathe"), pending: true });
  }

  Store.replace(state);
};
