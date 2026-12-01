# Les révisions d'Anatole : guide du projet (v1.1.0)

Application web de révisions (quiz) installable sur iPhone. Aucun serveur : ce sont des fichiers statiques. Les profils sont enregistrés sur chaque téléphone.

## 1. Parcours dans l'application

```
Accueil
├── 🎒 Niveau scolaire
│   ├── 6e → 📜 Histoire · Premiers États, premières écritures
│   │         └ catégories : Ur et la Mésopotamie · L'Étendard d'Ur · L'Égypte et le pharaon · Gizeh et les pyramides · Les premières écritures · Vocabulaire et repères
│   └── CM1 → ➗ Mathématiques
│             └ catégories : Nombres et numération · Calcul · Fractions · Nombres décimaux · Grandeurs et mesures · Géométrie · Problèmes
└── 🌏 Langue
    └── Langue khmer → ក Alphabet et chiffres  (+ 📊 Tableau de bord)
              └ catégories : Consonnes · Voyelles · Chiffres · L'écriture khmère
```
Dans chaque matière : « Tout mélanger » (10 / 20 / 50 questions) ou une catégorie précise.

### Tableau de bord (khmer)
Il affiche chaque consonne (1re et 2e série), chaque voyelle et chaque chiffre avec un niveau de maîtrise : à découvrir, à revoir, en progrès, bien, maîtrisé. Une case touchée lance un entraînement sur cet élément ; « Réviser mes points faibles » lance un quiz ciblé. Règles de maîtrise : `js/mastery.js` (fonction `masteryLevel`).

## 2. Structure du projet

```
index.html               Squelette des écrans
manifest.webmanifest     Nom, icônes, mode « application »
sw.js                    Mode hors ligne + mises à jour automatiques
css/theme.css            Couleurs, arrondis, polices  ← design
css/style.css            Mise en page
js/main.js               Démarrage
js/config.js             Chargement des données
js/store.js              Profils, sauvegarde locale, migrations, export/import
js/engine.js             Comparaison des réponses, tirage des questions, points
js/mastery.js            Maîtrise par compétence (tableau de bord)
js/badges.js             Évaluation des badges
js/audio.js              Sons
js/ui.js                 Écrans et actions
data/config.json         Sections, niveaux, matières, catégories, points, avatars, récompenses, version
data/badges.json         Badges et règles
data/decks/*.json        Questions (une matière peut avoir plusieurs fichiers)
data/dashboards/*.json   Éléments affichés dans un tableau de bord
data/ids.lock.json       Registre des identifiants de questions publiés
assets/                  Image d'accueil et icônes
tools/validate.py        Contrôle des données avant publication
```

## 3. Règles d'or pour ne jamais perdre la progression
1. Ne jamais changer `storageKey` (`quizHistoire6e`).
2. Ne jamais supprimer, renommer ni réutiliser un identifiant de question. Pour retirer une question : ajoute son identifiant dans `retired` de `ids.lock.json`.
3. Publier à la même adresse web.
4. Changement de structure des profils : incrémenter `SCHEMA` dans `js/store.js` et ajouter une fonction dans `MIGRATIONS`.
5. Toujours lancer `python tools/validate.py` avant de publier (il bloque si un identifiant a disparu).

## 4. Recettes

### Ajouter des questions
Ajoute à la fin d'un fichier de `data/decks/` (ou crée un nouveau fichier et déclare-le dans `files`). `cat` = catégorie de la matière dans `config.json`.

Choix (la **première** valeur de `c` est la bonne réponse, ordre mélangé à l'affichage, 4 choix minimum) :
```json
{ "id": "m136", "t": "m", "cat": "calcul", "q": "Combien font 9 × 9 ?", "c": ["81", "72", "99", "18"], "why": "9 × 9 = 81." }
```
Saisie (`a` = réponses acceptées, accents obligatoires ; `show` = réponse affichée en cas d'erreur) :
```json
{ "id": "q102", "t": "t", "cat": "ecritures", "q": "…", "a": ["hiéroglyphes", "hiéroglyphe"], "show": "hiéroglyphes", "why": "…" }
```
Champs optionnels : `"big": "ក"` (grand caractère sous la question), `"kh": 1` (réponses en police khmère), `"skill": "ក"` ou `["១","០"]` (compétence suivie par le tableau de bord, doit exister dans `data/dashboards/…`).
Puis : `python tools/validate.py --update-lock`.

### Ajouter une catégorie
Dans `config.json`, dans `categories` de la matière : `{ "id": "temps", "icon": "⏰", "name": "Heures et durées" }`, puis donner `"cat": "temps"` aux questions concernées.

### Ajouter une matière
1. Crée `data/decks/francais.json`.
2. Dans `config.json` → `decks` : `{ "id": "francais", "level": "cm1", "icon": "📖", "name": "Français", "desc": "…", "files": ["francais.json"], "typedHint": "Écris ta réponse", "categories": [ … ] }`.

### Ajouter un niveau ou une section
- Niveau : dans `levels` de `config.json`, puis ajouter son identifiant dans la liste `levels` d'une section.
- Section (nouvelle entrée du menu de départ) : dans `sections`, par exemple `{ "id": "autres", "icon": "🎨", "name": "Découverte", "sub": "…", "levels": ["…"] }`.

### Ajouter un tableau de bord à une matière
Crée `data/dashboards/xxx.json` (groupes d'éléments `{ "g": "symbole", "l": "légende" }`), ajoute `"dashboard": "xxx.json"` à la matière et un `skill` aux questions concernées.

### Badges
`data/badges.json`. Règles : `stat` (champ + `gte`), `distinct` (questions différentes réussies, `deck` optionnel), `decksPlayed`, `deckComplete`, `mastered` (éléments maîtrisés du tableau de bord : `deck`, `groups`, `gte`). Nouveau type de règle = un `case` dans `js/badges.js`.

### Points, récompenses, formats de partie
`scoring`, `defaultRewards`, `sessions`, `categorySize` dans `config.json`. Les récompenses par défaut ne s'appliquent qu'aux nouveaux profils.

### Design
Couleurs et polices : `css/theme.css`. Mise en page : `css/style.css`. Image d'accueil : `assets/hero.jpg`. Icônes : `assets/icons/` (180, 192 et 512 px).

## 5. Publier et mettre à jour
Hébergement statique (GitHub Pages, Cloudflare Pages, Netlify…). Publier = déposer **le contenu** du dossier à la racine du dépôt (avec ses sous-dossiers).

À chaque version :
1. Modifier ce qu'il faut.
2. Mettre à jour `version` (et `news`, message affiché une fois) dans `data/config.json`, et la même valeur dans `VERSION` de `sw.js`.
3. `python tools/validate.py`
4. Publier.

Les téléphones récupèrent la mise à jour au prochain lancement avec connexion (réseau d'abord, copie locale hors connexion).

## 6. Tester en local
```
cd revisions-anatole
python -m http.server 8080
```
Puis http://localhost:8080 (le double-clic sur `index.html` ne fonctionne pas : les modules JavaScript exigent un serveur).

## 7. Sauvegarde et limites
- Profils dans le `localStorage` de chaque appareil : un profil par téléphone, pas de synchronisation. Exporter régulièrement (bouton « Exporter »).
- Safari peut effacer les données d'un site inutilisé pendant 7 jours dans le navigateur ; l'app ajoutée à l'écran d'accueil est mieux protégée, mais l'export reste la sécurité.
- Les notes de romanisation du khmer suivent le système du Département géographique cambodgien (ka, kha, ko…) ; les noms des chiffres (soun, muoy, pii/pir, bei, buon, pram…) varient légèrement selon les sources, les variantes courantes sont acceptées.
