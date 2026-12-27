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

## Ajouter une question partagée

Le bouton **Modifier les questions** ouvre `questions.js` dans GitHub. Connectez-vous
à GitHub, cliquez sur le crayon pour modifier le fichier, puis ajoutez un objet
à la liste `questions` en suivant le format des questions existantes, par exemple :

```js
{
  "id": "nouvelle-question-1",
  "year": "Juin 2026",
  "tag": "Thème",
  "question": "Écris la question ici",
  "answer": "Écris la correction ici",
  "visual": ""
}
```

Ajoutez une virgule après la question précédente, puis enregistrez avec
**Commit changes**. GitHub Pages republiera le site automatiquement.

Les questions sont enregistrées dans le fichier du site et sont visibles par
tout le monde après la publication. Il n’y a pas de formulaire d’administration
ni de mot de passe sur le site.

## Exercice de géographie

Dans l’onglet **Exercices**, la carte interactive apparaît en premier. Choisis un
nom puis son emplacement sur la carte, ou glisse le nom sur la carte. L’exercice
fonctionne aussi au toucher et peut être recommencé à tout moment.
L’image de fond fournie est utilisée telle quelle, sans modification.

## Publier sur GitHub Pages

Après avoir poussé les modifications sur la branche `main`, ouvrez GitHub →
**Settings** → **Pages** → **Build and deployment** et configurez la source de
publication si nécessaire.