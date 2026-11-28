---
name: nouvel-ecran
description: Construire ou refaire un écran de l'appli budget à partir d'une capture de docs/captures/ et des exigences. À utiliser dès qu'on crée ou modifie un écran (onglet, page, formulaire, liste) de la web app.
argument-hint: "<capture, ex. 03-budgets.png> [nom de l'écran]"
---

# Construire un écran depuis une capture

Argument reçu : `$ARGUMENTS`

## 1. Comprendre la cible
- Ouvre la capture dans `docs/captures/` (outil Read sur l'image) et décris précisément ce qu'on voit : zones, textes, montants, couleurs, icônes, espacements.
- Relis la section correspondante de `docs/EXIGENCES.md`. En cas de contradiction entre capture et exigences, signale-la à l'utilisateur avant de coder.
- Liste les données nécessaires (transactions, budgets, catégories…) et vérifie qu'elles existent dans `web/js/storage.js`.

## 2. Coder (stack : HTML/CSS/JS vanilla, aucun framework)
1. **Onglet / route** : ajoute ou mets à jour l'entrée dans `tabs` de `web/data/config.js` si l'écran est un onglet.
2. **Écran** : ajoute la fonction dans l'objet `screens` de `web/js/app.js`. Si elle dépasse ~80 lignes, crée `web/js/screens/<id>.js` et charge-le dans `web/index.html`.
3. **Contenu** : textes, catégories, listes fixes → `web/data/`, jamais en dur dans le JS.
4. **Styles** : dans `web/css/styles.css`, uniquement via les variables `--…` de `:root` (le mode sombre doit marcher sans règle en plus).
5. **Graphiques** : en SVG inline, sans librairie.
6. **Montants** : toujours en centimes (entiers), affichés avec `formatMoney()`.
7. **Hors-ligne** : tout nouveau fichier de `web/` doit être ajouté à `FILES` dans `web/sw.js` (le hook du projet le rappelle).

## 3. Tester
- Ajoute au moins un test dans `tests/` (Playwright) qui ouvre l'écran, vérifie un élément clé et l'absence d'erreur console.
- Lance le serveur local (`.claude/launch.json` → "web") et vérifie l'écran en taille mobile (375×812), en clair **et** en sombre.

## 4. Comparer à la capture
- Lance le subagent `revue-ecran` avec le nom de la capture et la route (`#<id>`) pour une comparaison indépendante.
- Corrige les écarts qu'il remonte, puis résume à l'utilisateur ce qui correspond et ce qui diffère encore.
