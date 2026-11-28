# Exigences — Application de gestion de budget

> Premier jet (28/11/2026) : mélange du fichier **« Budget exemple.xlsx »** (modèle de budget)
> et de l'appli **Moneyboard** utilisée aujourd'hui (façon de saisir et de consulter).
> Les points marqués **❓** sont des choix faits par défaut, à valider.

## 1. Identité
- **Nom de l'appli :** ❓ « Budget » en attendant le vrai nom
- **Références :** fichier Excel « Budget exemple » + appli Moneyboard (iOS)
- **Langue :** français · **Devise :** euro
- **Plateformes :** iPhone (web app installable) + Android (APK), même code

## 2. Ce qui vient de l'Excel (le modèle de budget)
| Excel | Dans l'appli |
|---|---|
| Un onglet par mois | Sélecteur de mois ‹ › en haut ; un nouveau mois **recopie le budget du mois précédent** |
| Solde précédent | Report **automatique** du solde du mois d'avant (ou montant saisi à la main) |
| Tableau Revenu (Salaire, Primes, Remboursements, Compte épargne, Autre) × Prévu / Réel | Onglet **Budget** › Revenus : prévu saisi, réel = somme des revenus saisis |
| Tableau Catégorie (13 catégories) × Prévu / Réel / Écart | Onglet **Budget** › Dépenses : une jauge par catégorie |
| Tableau détaillé : Catégorie, Type, Prévu, Dépensé, Remboursé, Réel, Reste | Postes dans chaque catégorie : prévu saisi ; dépensé / remboursé / réel / reste calculés |
| Aperçu : Prévisionnel, Solde, Écart | Onglet **Aperçu** (+ récapitulatif en bas de Budget) |
| Chèques en cours | Case **« En attente »** sur une opération → « Solde en banque » |
| 2 camemberts (prévu / réel par catégorie) | Onglet **Stats** : barres classées réel par catégorie avec repère du prévu (plus lisible que 2 camemberts de 13 parts) |

**Formules reprises :**
- Réel = Dépensé − Remboursé ; Reste = Prévu − Réel
- Solde = Solde précédent + Revenus réels − Dépenses réelles
- Prévisionnel = Solde précédent + Revenus réels (ou prévus s'il n'y en a pas encore) − Dépenses prévues
- Écart = Prévisionnel − Solde
- ❓ Solde en banque = Solde + opérations en attente (dans l'Excel, « Chèques en cours » est ajouté au solde ; ici il est affiché à part)

**Catégories :** Maison, Loisirs, Imprévus, Épargne, Impôts, Repas, Achats, Cadeaux, Voyages, Sorties, Santé, Travail, Soins.
**Postes par défaut :** ceux de l'Excel (Courses, Transfert compte commun, Abonnements…, Kiné, Médecins, etc.). On peut renommer, ajouter ou supprimer un poste.

## 3. Ce qui vient de Moneyboard (l'usage au quotidien)
- [x] Bouton **+** pour saisir vite une opération : Dépense / Revenu / Remboursement, montant, date, catégorie + poste (ou source de revenu), libellé, « en attente »
- [x] Liste des **opérations** groupées par jour, filtres (toutes, dépenses, entrées, en attente), modification / suppression en touchant une ligne
- [x] **Budgets** avec barres de progression et alerte « Dépassé de … »
- [x] **Report** du solde d'un mois sur l'autre
- [x] **Graphiques** : dépenses par catégorie, revenus vs dépenses sur 6 mois (+ tableau des chiffres)
- [x] **Export CSV** des opérations, sauvegarde / import des données (fichier JSON)
- [x] Mode sombre automatique
- [ ] ❓ Opérations **récurrentes** automatiques (loyer, abonnements…) — aujourd'hui c'est le budget prévu qui est recopié chaque mois, pas les opérations
- [ ] ❓ Vue **calendrier**
- [ ] ❓ **Plusieurs comptes** (courant, épargne, carte de crédit)
- [ ] ❓ Personnaliser les **catégories** (ajout, couleur, icône)
- [ ] ❓ **Import de relevé bancaire** CSV
- [ ] ❓ Verrouillage Face ID / code
- Non retenu (pas faisable ou pas utile en web app) : iCloud, Apple Watch, Siri, widgets, partage multi-utilisateurs

## 4. Écrans (premier jet)
| Onglet | Contenu |
|---|---|
| Aperçu | Solde (+ solde en banque), Prévisionnel, Écart, Mois précédent, jauges revenus/dépenses, top 5 budgets, 5 dernières opérations |
| Opérations | Filtres, totaux entrées/sorties/solde, liste par jour |
| Budget | Solde précédent (auto/manuel), revenus prévu/réel, 13 catégories dépliables avec leurs postes, récapitulatif |
| Stats | Dépenses par catégorie (réel + repère prévu), revenus vs dépenses sur 6 mois |
| Réglages | Charger l'exemple, export sauvegarde / CSV, import, tout effacer, version |

## 5. Données
- Stockage : **local uniquement** sur le téléphone (pas de compte, pas de serveur)
- Usage familial : **chacun son propre budget** sur son téléphone, pas de budget commun (décidé le 28/11/2026)
- Montants en centimes ; un poste garde le même identifiant d'un mois à l'autre

## 6. Contraintes
- Version iOS minimale : ❓ (iOS 16.4+ conseillé pour une web app installée)
- Livrable attendu : ❓ (rendu école, usage perso…)
- Date limite : ❓

## 7. Captures
- Aucune pour l'instant. Déposer des captures de Moneyboard dans `docs/captures/` pour caler la mise en page.
