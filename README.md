# Budget

Appli de gestion de budget mensuel, pour iPhone et Android : revenus et dépenses prévus / réels, 13 catégories, postes, report du solde d'un mois sur l'autre, graphiques.

## Installer l'appli

Ouvre le lien de l'appli (rubrique **Pages** du dépôt, ou le lien qu'on t'a envoyé), puis :

**iPhone (Safari)**
1. Touche le bouton **Partager** (carré avec une flèche).
2. Choisis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Lance l'appli depuis son icône : elle marche aussi sans connexion.

**Android (Chrome)**
1. Menu **⋮** > **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
2. Lance l'appli depuis son icône : elle marche aussi sans connexion.

> L'APK de la rubrique **Releases** n'est pas encore installable (il n'est pas encore signé) : utilise la méthode ci-dessus.

## Tes données

- Tout reste **sur ton téléphone** : pas de compte, pas de serveur. Personne d'autre ne voit tes chiffres.
- Chaque personne a donc **son propre budget**, sur son propre téléphone.
- Pense à faire **Réglages > Exporter la sauvegarde** de temps en temps (si tu changes de téléphone ou effaces Safari, les données partent avec).
- Pour essayer : **Réglages > Charger l'exemple** (remplace tes données).

## Pour les développeurs

- Web app en HTML / CSS / JavaScript sans framework (`web/`), APK Android = WebView (`android/`).
- Chaque push sur `main` : tests Playwright, APK publié en Release, site mis à jour sur GitHub Pages (`.github/workflows/build.yml`).
- Lancer en local : `powershell -File tools/serve.ps1` puis http://localhost:8080
- Tests : `npm install` puis `npx playwright test`
