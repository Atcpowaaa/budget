# Projet : application de gestion de budget (iPhone + Android)

## Contexte
- Appli de gestion de budget construite comme l'appli TOEIC grammaire : **appli hybride**, une seule base web.
- Exigences : `docs/EXIGENCES.md`. Captures de référence : `docs/captures/` (elles font foi pour la mise en page).
- Toujours relire ces deux sources avant de coder un écran.

## Stack (identique au projet TOEIC)
- **Web (cœur commun)** : HTML5 + CSS3 (variables, clair/sombre auto) + JavaScript vanilla, sans framework. SVG pour les graphiques. `localStorage` pour les données (pas de serveur, pas de compte).
- **Contenu séparé** dans `web/data/` (config, catégories, textes).
- **iPhone** : web app installable (PWA) — `manifest.webmanifest`, icônes, `sw.js` (hors ligne + mise à jour auto), hébergée sur GitHub Pages.
- **Android** : APK = une seule classe Java `MainActivity` avec WebView qui charge `web/` embarqué (via WebViewAssetLoader). Gradle + plugin Android. Mises à jour via PackageInstaller (à faire, lit `version.json`). Clé de signature commune via secrets GitHub.
- **CI** : `.github/workflows/build.yml` → tests Playwright, APK signé + Release GitHub avec `version.json`, publication GitHub Pages.
- **Tests** : Playwright + Chromium, profils iPhone et Android (`tests/`).

## Arborescence
- `web/` — l'appli (index.html, css/, js/, data/, icons/, manifest, sw.js, version.json)
- `android/` — projet Android (WebView) ; les assets = `../web`
- `tests/` — tests Playwright
- `tools/serve.ps1` — serveur local sans Node (`.claude/launch.json` → "web", port 8080)
- `docs/` — exigences et captures

## Conventions
- Interface et textes en français. Montants stockés en **centimes (entiers)**, affichés via `formatMoney()`.
- Tout nouveau fichier web à mettre en cache doit être ajouté à la liste `FILES` de `web/sw.js`.
- `__VERSION__` dans `sw.js` et `version.json` sont réécrits par la CI.

## Automatisations Claude Code (`.claude/`)
- **Skill `/nouvel-ecran <capture>`** : construit un écran depuis une capture (onglet, écran, data, styles, sw.js, test, comparaison).
- **Skill `/publier [message]`** (utilisateur uniquement) : commit, push sur main, suivi de la CI jusqu'à la Release et GitHub Pages.
- **Subagent `revue-ecran`** : compare un écran à sa capture en iPhone clair/sombre, lecture seule.
- **Hooks** (`.claude/settings.json`, scripts dans `tools/hooks/`) :
  - PreToolUse `protect.ps1` : bloque l'écriture des clés `*.jks`/`*.keystore` et de `web/version.json`.
  - PostToolUse `check-sw-cache.ps1` : signale tout fichier de `web/` absent de `FILES` dans `web/sw.js`.
- Les scripts `.ps1` doivent rester en UTF-8 **avec BOM** (sinon PowerShell 5.1 casse les accents).

## Environnement
- Windows 11. GitHub CLI installé (`C:\Program Files\GitHub CLI\gh.exe`). Node, Java et Python ne sont pas installés en local : les builds APK passent par GitHub Actions ; pour lancer Playwright en local il faut installer Node.

## Secrets GitHub à créer (signature APK)
`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Sans eux, l'APK de release n'est pas signé (non installable).
