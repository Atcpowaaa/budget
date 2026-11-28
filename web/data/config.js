// Contenu et paramètres de l'appli, séparés du code (comme data/ dans l'appli TOEIC).
// Catégories, sources de revenus et postes repris du fichier « Budget exemple.xlsx ».
window.APP_CONFIG = {
  appName: "Budget",
  currency: "EUR",
  locale: "fr-FR",

  // Onglets de la barre du bas.
  tabs: [
    { id: "apercu", label: "Aperçu", icon: "🏠", monthly: true },
    { id: "operations", label: "Opérations", icon: "📋", monthly: true },
    { id: "budget", label: "Budget", icon: "🎯", monthly: true },
    { id: "stats", label: "Stats", icon: "📊", monthly: true },
    { id: "reglages", label: "Réglages", icon: "⚙️", monthly: false }
  ],

  // Sources de revenus (tableau « Revenu » de l'Excel).
  incomeSources: [
    { id: "salaire", label: "Salaire", icon: "💼" },
    { id: "primes", label: "Primes", icon: "⭐" },
    { id: "remboursements", label: "Remboursements", icon: "↩️" },
    { id: "epargne", label: "Compte épargne", icon: "🐷" },
    { id: "autre", label: "Autre", icon: "➕" }
  ],

  // Catégories de dépenses (tableau « Catégorie » de l'Excel).
  categories: [
    { id: "maison", label: "Maison", icon: "🏠" },
    { id: "loisirs", label: "Loisirs", icon: "🎮" },
    { id: "imprevus", label: "Imprévus", icon: "⚠️" },
    { id: "epargne", label: "Épargne", icon: "🐷" },
    { id: "impots", label: "Impôts", icon: "🏛️" },
    { id: "repas", label: "Repas", icon: "🍽️" },
    { id: "achats", label: "Achats", icon: "🛍️" },
    { id: "cadeaux", label: "Cadeaux", icon: "🎁" },
    { id: "voyages", label: "Voyages", icon: "✈️" },
    { id: "sorties", label: "Sorties", icon: "🎉" },
    { id: "sante", label: "Santé", icon: "🩺" },
    { id: "travail", label: "Travail", icon: "💻" },
    { id: "soins", label: "Soins", icon: "💆" }
  ],

  // Postes de dépenses par défaut (tableau détaillé de l'Excel, colonne « Type »).
  defaultPostes: [
    { cat: "epargne", label: "Virement compte épargne" },
    { cat: "imprevus", label: "Fonds d'urgence" },
    { cat: "loisirs", label: "Abonnements films/séries" },
    { cat: "loisirs", label: "Abonnements musique" },
    { cat: "loisirs", label: "Abonnement sport" },
    { cat: "loisirs", label: "Hobbies" },
    { cat: "loisirs", label: "Jeux d'argent" },
    { cat: "loisirs", label: "Pilates" },
    { cat: "maison", label: "Transfert compte commun" },
    { cat: "maison", label: "Courses" },
    { cat: "impots", label: "Impôts" },
    { cat: "repas", label: "Restaurants" },
    { cat: "repas", label: "Repas travail" },
    { cat: "achats", label: "Global" },
    { cat: "cadeaux", label: "Noël" },
    { cat: "voyages", label: "Bourgogne" },
    { cat: "sante", label: "Kiné" },
    { cat: "sante", label: "Médecins" }
  ]
};
