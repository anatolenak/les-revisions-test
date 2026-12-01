#!/usr/bin/env python3
"""Vérifie la cohérence des données avant publication.
Usage : python tools/validate.py            -> contrôle
        python tools/validate.py --update-lock   -> enregistre les nouveaux identifiants de questions
"""
import json, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
errors, warnings = [], []
def err(m): errors.append(m)
def warn(m): warnings.append(m)
def load(p):
    try:
        return json.loads((ROOT / p).read_text(encoding='utf-8'))
    except Exception as e:
        err(f"{p} : JSON illisible ({e})"); return None

cfg = load('data/config.json'); badges = load('data/badges.json'); lock = load('data/ids.lock.json')
if not (cfg and badges is not None and lock): sys.exit("Erreur fatale : fichiers de données illisibles.\n" + "\n".join(errors))

level_ids = [l['id'] for l in cfg['levels']]
deck_ids = [d['id'] for d in cfg['decks']]
if len(set(level_ids)) != len(level_ids): err("config : identifiants de niveaux en double")
if len(set(deck_ids)) != len(deck_ids): err("config : identifiants de matières en double")

all_ids = []
for d in cfg['decks']:
    if d['level'] not in level_ids: err(f"matière « {d['id']} » : niveau inconnu « {d['level']} »")
    qs = load('data/decks/' + d['file'])
    if qs is None: continue
    for i, q in enumerate(qs):
        ref = f"{d['file']} #{i+1} ({q.get('id','?')})"
        if not q.get('id'): err(f"{ref} : identifiant manquant"); continue
        all_ids.append(q['id'])
        if q.get('t') not in ('m', 't'): err(f"{ref} : « t » doit valoir 'm' (choix) ou 't' (saisie)")
        if not q.get('q'): err(f"{ref} : énoncé vide")
        if not q.get('why'): warn(f"{ref} : explication « why » manquante")
        if q.get('t') == 'm':
            c = q.get('c') or []
            if len(c) < 4: err(f"{ref} : au moins 4 choix requis (la 1re valeur est la bonne réponse)")
            if len(set(c)) != len(c): err(f"{ref} : choix en double")
        if q.get('t') == 't':
            if not q.get('a'): err(f"{ref} : liste de réponses acceptées « a » manquante")
            if not q.get('show'): err(f"{ref} : réponse affichée « show » manquante")

dups = {i for i in all_ids if all_ids.count(i) > 1}
if dups: err("identifiants de questions en double : " + ", ".join(sorted(dups)))

# Protection de la progression : un identifiant publié ne doit jamais disparaître
retired = set(lock.get('retired', []))
missing = [i for i in lock['ids'] if i not in all_ids and i not in retired]
if missing: err("identifiants supprimés ou renommés (la progression serait perdue) : " + ", ".join(missing[:15]) + (" …" if len(missing) > 15 else ""))
new = [i for i in all_ids if i not in lock['ids']]
if new: warn(f"{len(new)} nouvel(le)s question(s) non enregistrée(s) dans ids.lock.json -> lance : python tools/validate.py --update-lock")

# Badges
bids = [b['id'] for b in badges]
if len(set(bids)) != len(bids): err("badges : identifiants en double")
for b in badges:
    r = b.get('rule', {}); t = r.get('type')
    if t not in ('stat', 'distinct', 'decksPlayed', 'deckComplete'): err(f"badge {b.get('id')} : type de règle inconnu « {t} »")
    if t == 'stat' and not {'field', 'gte'} <= r.keys(): err(f"badge {b['id']} : « field » et « gte » requis")
    if t == 'distinct' and 'gte' not in r: err(f"badge {b['id']} : « gte » requis")
    for dk in ([r['deck']] if r.get('deck') else []) + r.get('decks', []):
        if dk not in deck_ids: err(f"badge {b['id']} : matière inconnue « {dk} »")

# Fichiers statiques
for f in ['index.html', 'manifest.webmanifest', 'sw.js', 'css/theme.css', 'css/style.css', 'assets/hero.jpg',
          'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png']:
    if not (ROOT / f).exists(): err(f"fichier manquant : {f}")
load('manifest.webmanifest')

if '--update-lock' in sys.argv and not errors:
    lock['ids'] = lock['ids'] + [i for i in all_ids if i not in lock['ids']]
    (ROOT / 'data/ids.lock.json').write_text(json.dumps(lock, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"ids.lock.json mis à jour ({len(lock['ids'])} identifiants).")

print(f"{len(all_ids)} questions · {len(cfg['decks'])} matières · {len(cfg['levels'])} niveaux · {len(badges)} badges · version {cfg['version']}")
for w in warnings: print("  ⚠", w)
for e in errors: print("  ✖", e)
print("OK ✅" if not errors else f"{len(errors)} erreur(s) ❌")
sys.exit(1 if errors else 0)
