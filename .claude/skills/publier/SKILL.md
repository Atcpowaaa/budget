---
name: publier
description: Publier une nouvelle version de l'appli (commit, push sur main, suivi de GitHub Actions jusqu'à la Release APK et GitHub Pages).
disable-model-invocation: true
argument-hint: "[message de version]"
---

# Publier une nouvelle version

Message fourni : `$ARGUMENTS`

## Avant de publier
1. `git status` et `git diff --stat` : montre à l'utilisateur ce qui part.
2. Vérifie que chaque fichier de `web/` (hors `sw.js`, `version.json`) est bien listé dans `FILES` de `web/sw.js`.
3. Si Node est installé, lance `npx playwright test` ; sinon dis-le clairement (les tests tourneront dans la CI).
4. Vérifie que `gh auth status` est OK et qu'un remote `origin` existe. Sinon, arrête-toi et explique quoi faire (`gh auth login`, `gh repo create`).

## Publier
5. Commit sur `main` avec un message en français (le message fourni, ou un résumé des changements), terminé par la ligne d'attribution Co-Authored-By prévue.
6. `git push origin main`.

## Suivre la CI
7. Récupère le run : `gh run list --branch main --limit 1`, puis `gh run watch <id> --exit-status` (en arrière-plan).
8. Si un job échoue : `gh run view <id> --log-failed`, explique la cause et propose un correctif (ne repousse pas sans accord).
9. Si tout passe, donne à l'utilisateur :
   - le lien de la Release (`gh release view --json url -q .url`) et la version ;
   - l'URL GitHub Pages pour l'iPhone (`gh api repos/{owner}/{repo}/pages -q .html_url`).
   - Rappelle que sans les secrets de signature (`KEYSTORE_BASE64`, …) l'APK n'est pas installable.
