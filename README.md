# revision

Site autonome de révision pour le milieu méditerranéen.

## Modifier les questions

Les questions sont centralisées dans `questions.js`. Chaque objet contient :

- `id` : identifiant unique
- `year` : année ou enseignant
- `tag` : thème affiché
- `question` : intitulé
- `answer` : correction
- `visual` : astuce visuelle

Pour ajouter une question, ajoute un nouvel objet dans la liste `questions` de `questions.js`.

Ouvrez `index.html` directement dans un navigateur ou servez le dossier localement :

```bash
python3 -m http.server 8000
```

## Publier sur GitHub Pages

Le dépôt contient le workflow `.github/workflows/pages.yml`. Après avoir poussé
les modifications sur la branche `main`, ouvrez GitHub → **Settings** →
**Pages** → **Build and deployment** → **Source : GitHub Actions**.

Le déploiement peut aussi être lancé depuis l’onglet **Actions** avec
**Run workflow**.