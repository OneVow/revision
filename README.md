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

Le panneau **Administration** permet aux personnes disposant de l’identifiant
et du mot de passe partagés d’ajouter des questions visibles par tous les
visiteurs. Le mot de passe est vérifié par une Supabase Edge Function; il ne
doit jamais être placé dans les fichiers publics du site.

1. Dans le **SQL Editor** du projet Supabase, exécutez `supabase/schema.sql`.
   Si l’ancien schéma avec l’adresse e-mail admin a déjà été installé, exécutez
   de nouveau ce fichier pour retirer l’ancienne règle d’insertion directe.
2. Déployez la fonction `supabase/functions/admin-api` avec la Supabase CLI
   (`supabase link --project-ref <project-ref>`, puis
   `supabase functions deploy admin-api`).
3. Configurez les secrets de la fonction dans Supabase **Edge Functions →
   Secrets** : `ADMIN_USERNAME` (par exemple `admin`), `ADMIN_PASSWORD` (au
   moins 24 octets aléatoires) et `ADMIN_SESSION_SECRET` (au moins 32
   caractères aléatoires). Ne partagez avec les collaborateurs que
   `ADMIN_USERNAME` et `ADMIN_PASSWORD`; gardez le secret de session privé.
   `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis à la fonction
   par l’environnement Supabase.
4. Renseignez l’URL du projet et sa clé publique (publishable/anon) dans
   `supabase-config.js`. Ces valeurs sont utilisées par le site public. N’y
   mettez jamais la clé `service_role` ni aucun secret.
5. Publiez les fichiers du site sur GitHub Pages. Ouvrez **Administration**,
   puis connectez-vous avec l’identifiant et le mot de passe configurés.

La fonction valide les données et insère les questions côté serveur. Les
règles RLS autorisent la lecture publique mais aucune insertion directe par
les visiteurs; seule la fonction, qui détient sa clé secrète côté serveur,
peut ajouter une question. Les sessions admin expirent après huit heures et
ne sont pas conservées après fermeture ou rechargement de la page. La
progression personnelle reste enregistrée dans le stockage local du navigateur.

## Publier sur GitHub Pages

Le dépôt contient le workflow `.github/workflows/pages.yml`. Après avoir poussé
les modifications sur la branche `main`, ouvrez GitHub → **Settings** →
**Pages** → **Build and deployment** → **Source : GitHub Actions**.

Le déploiement peut aussi être lancé depuis l’onglet **Actions** avec
**Run workflow**.