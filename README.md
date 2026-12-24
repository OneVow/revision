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

## Ajouter des questions depuis le site avec Supabase

Le panneau **Administration** permet à l’administrateur d’ajouter des questions
enregistrées dans Supabase et visibles par tous les visiteurs.

1. Créez un projet Supabase et ouvrez son **SQL Editor**.
2. Copiez `supabase/schema.sql` dans le SQL Editor. Remplacez
   `REMPLACER_PAR_EMAIL_ADMIN` par l’adresse e-mail de votre compte admin avant
   d’exécuter le script.
3. Dans Supabase **Authentication**, créez l’utilisateur admin avec cette même
   adresse e-mail et un mot de passe robuste. Désactivez les inscriptions
   publiques : seuls les comptes que vous créez dans le tableau de bord doivent
   pouvoir se connecter.
4. Copiez `supabase-config.js` en y renseignant l’URL du projet, sa clé publique
   (publishable/anon) et l’adresse e-mail admin. Ces valeurs sont utilisées par
   le site public. N’y mettez jamais la clé `service_role` ou une clé secrète.
5. Publiez les fichiers sur GitHub Pages. Ouvrez **Administration** sur le site
   et connectez-vous avec le compte créé dans Supabase.

Les règles RLS de `supabase/schema.sql` autorisent la lecture publique des
questions ajoutées, mais limitent leur insertion à l’adresse admin configurée.
La progression personnelle reste enregistrée dans le stockage local du navigateur.

## Publier sur GitHub Pages

Le dépôt contient le workflow `.github/workflows/pages.yml`. Après avoir poussé
les modifications sur la branche `main`, ouvrez GitHub → **Settings** →
**Pages** → **Build and deployment** → **Source : GitHub Actions**.

Le déploiement peut aussi être lancé depuis l’onglet **Actions** avec
**Run workflow**.