# Cap

Une appli pour le téléphone qui aide à avancer jour après jour : ce qu'il y a à faire maintenant, les habitudes du quotidien, la santé, l'argent et l'anglais, avec en haut un objectif qui avance.

- Marche **sans réseau** (elle garde une copie sur le téléphone).
- Se **synchronise** avec un fichier JSON d'un dépôt GitHub **privé** quand le réseau revient.
- Ce dépôt est public : il ne contient **que le code**. Aucune donnée personnelle, aucune clé.

## L'installer sur le téléphone (Android)

1. Ouvrir l'adresse de l'appli dans **Chrome** : https://hanoko-aus.github.io/cap/
2. Menu **⋮** → **Ajouter à l'écran d'accueil** (ou « Installer l'appli »).
3. L'ouvrir depuis l'écran d'accueil, puis **☰ → Branchement et réglages**.

## La brancher sur le Cerveau

Il faut une clé GitHub qui ne donne accès **qu'au dépôt privé** des données :

1. Sur GitHub (ordinateur ou téléphone) : photo de profil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Nom : `Cap téléphone`. Durée : **1 an**.
3. **Repository access** → **Only select repositories** → choisir le dépôt des données.
4. **Permissions** → **Repository permissions** → **Contents** : **Read and write**. Rien d'autre.
5. **Generate token**, copier la clé (elle commence par `github_pat_`).
6. Dans l'appli, **Branchement et réglages** : propriétaire, dépôt, fichier (`appli/donnees/etat.json`), branche (`main`), coller la clé → **Enregistrer et tester**.

La clé reste seulement sur le téléphone. Si elle est perdue ou volée : la supprimer sur GitHub (même page) et en créer une nouvelle.

## Pour développer

```bash
npm test                     # tests (Node 22)
python3 -m http.server 8080  # puis ouvrir http://localhost:8080
python3 scripts/icons.py     # régénérer les icônes
```

Pas de framework, pas de compilation : HTML, CSS et modules JavaScript. À chaque publication, changer `VERSION` dans `sw.js` pour que les téléphones prennent la nouvelle version.

Le format des données est décrit par `js/state.js` ; `exemple/etat.json` est un exemple **fictif**.
