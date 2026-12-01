# Les révisions d'Anatole : guide du projet

Application web de révisions (quiz) installable sur iPhone. Elle ne contient **aucun serveur** : ce sont des fichiers statiques (HTML, CSS, JavaScript, JSON). Les profils sont enregistrés sur chaque téléphone.

## 1. Structure

```
revisions-anatole/
├── index.html               Squelette des écrans (structure uniquement)
├── manifest.webmanifest     Nom, icônes, mode « application »
├── sw.js                    Mode hors ligne + récupération automatique des mises à jour
├── css/
│   ├── theme.css            Couleurs, arrondis, polices  ← changer le design ici
│   └── style.css            Mise en page (utilise les variables du thème)
├── js/
│   ├── main.js              Démarrage
│   ├── config.js            Chargement des données (config, questions, badges)
│   ├── store.js             Profils, sauvegarde locale, migrations, export/import
│   ├── engine.js            Règles du quiz : comparaison des réponses, tirage, points
│   ├── badges.js            Évaluation des badges (règles déclaratives)
│   ├── audio.js             Sons
│   └── ui.js                Écrans et actions
├── data/
│   ├── config.json          Niveaux, matières, points, avatars, récompenses par défaut, version
│   ├── badges.json          Badges et leurs règles
│   ├── decks/*.json         Une matière = un fichier de questions
│   └── ids.lock.json        Registre des identifiants de questions déjà publiés
├── assets/                  Image d'accueil et icônes
└── tools/validate.py        Contrôle des données avant publication
```

Principe : **les données (data/) et le design (css/) se modifient sans toucher au code (js/)**. Le code ne change que pour une vraie nouvelle fonctionnalité.

## 2. Règles d'or pour ne jamais perdre la progression

1. **Ne jamais changer `storageKey`** (`quizHistoire6e`) dans `config.json`.
2. **Ne jamais supprimer ni renommer un identifiant de question** (`q001`, `m012`, `k005`…). La progression de chaque enfant est enregistrée par identifiant. Pour retirer une question, ajoute son identifiant dans `retired` de `ids.lock.json`.
3. **Ne jamais réutiliser un identifiant** pour une autre question.
4. **Publier à la même adresse web** (changer d'adresse crée un stockage vide).
5. **Changement de structure des profils** : incrémenter `SCHEMA` dans `js/store.js` et écrire une fonction dans `MIGRATIONS` qui transforme les anciens profils.
6. Lancer `python tools/validate.py` avant chaque publication : il refuse la publication si un identifiant a disparu.

## 3. Recettes courantes

### Ajouter des questions
Ajoute des objets **à la fin** du fichier de la matière (`data/decks/xxx.json`) avec de nouveaux identifiants.

Question à choix (la **première** valeur de `c` est la bonne réponse, l'ordre est mélangé à l'affichage, 4 choix minimum) :
```json
{ "id": "q102", "t": "m", "q": "Question ?", "c": ["Bonne réponse", "Faux 1", "Faux 2", "Faux 3"], "why": "Explication affichée après la réponse." }
```
Question à saisir (`a` = réponses acceptées, accents obligatoires ; `show` = réponse affichée en cas d'erreur) :
```json
{ "id": "q103", "t": "t", "q": "Question ?", "a": ["hiéroglyphes", "hiéroglyphe"], "show": "hiéroglyphes", "why": "Explication." }
```
Champs optionnels : `"big": "ក"` (grand caractère affiché sous la question), `"kh": 1` (réponses affichées en police khmère).
Puis : `python tools/validate.py --update-lock`.

### Ajouter une matière
1. Crée `data/decks/francais.json` (liste de questions, identifiants préfixés par exemple `f001`).
2. Dans `data/config.json`, ajoute dans `decks` : `{ "id": "francais", "level": "cm1", "icon": "📖", "name": "Français", "desc": "…", "file": "francais.json", "typedHint": "Écris ta réponse" }`.

### Ajouter un niveau
Dans `data/config.json`, ajoute dans `levels` : `{ "id": "ce2", "icon": "🎓", "name": "CE2", "sub": "Maths", "bonus": false }`, puis rattache des matières avec `"level": "ce2"`.

### Ajouter ou modifier un badge
Dans `data/badges.json`. Règles disponibles :
- `{ "type": "stat", "field": "sessions|totalCorrect|perfect|bestCombo|bestStreak|points|marathons", "gte": 10 }`
- `{ "type": "distinct", "deck": "maths", "gte": 30 }` (questions différentes réussies ; sans `deck` = toutes matières)
- `{ "type": "decksPlayed", "decks": ["hist", "maths"] }`
- `{ "type": "deckComplete" }` (toutes les questions d'une matière réussies ; `deck` optionnel)

Un nouveau type de règle = un `case` à ajouter dans `js/badges.js`. Les badges déjà gagnés sont conservés.

### Récompenses et points
- Récompenses proposées aux **nouveaux** profils : `defaultRewards` dans `config.json`. Les profils existants gardent leurs récompenses (les parents peuvent en ajouter dans l'espace parent).
- Barème : `scoring` dans `config.json` (points par type de question, bonus de combo, bonus sans faute, points par niveau).
- Formats de partie : `sessions` dans `config.json`.

### Changer le design
- Couleurs, arrondis, polices : `css/theme.css`.
- Mise en page : `css/style.css`.
- Image d'accueil : remplacer `assets/hero.jpg`. Icône d'application : remplacer les PNG de `assets/icons/` (180, 192 et 512 px).
- Nouveau thème complet : dupliquer `theme.css` (par exemple `theme-nuit.css`) et changer la ligne `<link>` dans `index.html`.

### Ajouter une fonctionnalité
Logique de jeu → `engine.js` ; badges → `badges.js` ; données/profils → `store.js` ; écran → HTML dans `index.html` + fonction dans `ui.js` + entrée dans `actions`. Les boutons utilisent `data-action="nom"`.

## 4. Publier et mettre à jour

Hébergement statique gratuit au choix : GitHub Pages, Cloudflare Pages ou Netlify. Publier = déposer **tout le dossier** (le site doit être servi en HTTPS).

À chaque version :
1. Modifier ce que tu veux (questions, badges, design, code).
2. Mettre à jour `version` (et éventuellement `news`, message affiché une fois) dans `data/config.json`.
3. Mettre la même version dans `VERSION` de `sw.js` (nettoie les anciens caches).
4. `python tools/validate.py`
5. Publier les fichiers modifiés.

Les téléphones récupèrent la mise à jour au prochain lancement avec connexion : le service worker demande toujours la dernière version en ligne et n'utilise la copie locale que hors connexion. Si un téléphone garde l'ancienne version, fermer complètement l'app puis la rouvrir.

## 5. Tester en local
```
cd revisions-anatole
python -m http.server 8080
```
Puis ouvrir http://localhost:8080 (le fichier `index.html` ne fonctionne pas en double-clic : les modules JavaScript exigent un serveur).

## 6. Sauvegarde et limites
- Les profils sont dans le `localStorage` de chaque appareil : **un profil par téléphone**, pas de synchronisation.
- Safari efface les données d'un site non utilisé pendant 7 jours s'il est ouvert dans le navigateur ; l'app ajoutée à l'écran d'accueil est mieux protégée, mais **exporter régulièrement les profils** (bouton « Exporter ») reste la sécurité.
- Pour une synchronisation ou un suivi à distance, il faudra ajouter un serveur (voir `store.js` : seules les fonctions `init` et `save` accèdent au stockage).
