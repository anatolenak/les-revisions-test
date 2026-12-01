#!/usr/bin/env python3
"""Vérifie la cohérence des données avant publication.
Usage : python tools/validate.py                 -> contrôle
        python tools/validate.py --update-lock   -> enregistre les nouveaux identifiants de questions
        python tools/validate.py --stats         -> nombre de questions par matière et catégorie
Types de questions : m (choix multiple), t (saisie), w (tracé au doigt)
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
for s in cfg.get('sections', []):
    for l in s['levels']:
        if l not in level_ids: err(f"section « {s['id']} » : niveau inconnu « {l} »")
in_sections = {l for s in cfg.get('sections', []) for l in s['levels']}
for l in level_ids:
    if l not in in_sections: warn(f"niveau « {l} » absent de toutes les sections (invisible dans le menu)")

all_ids, stats = [], {}
for d in cfg['decks']:
    if d['level'] not in level_ids: err(f"matière « {d['id']} » : niveau inconnu « {d['level']} »")
    cats = {c['id'] for c in d.get('categories', [])}
    dash = load('data/dashboards/' + d['dashboard']) if d.get('dashboard') else None
    dash_skills = {it['g'] for g in dash['groups'] for it in g['items']} if dash else set()
    used_skills = set()
    for f in d.get('files') or [d.get('file')]:
        qs = load('data/decks/' + str(f))
        if qs is None: continue
        for i, q in enumerate(qs):
            ref = f"{f} #{i+1} ({q.get('id','?')})"
            if not q.get('id'): err(f"{ref} : identifiant manquant"); continue
            all_ids.append(q['id'])
            if q.get('t') not in ('m', 't', 'w'): err(f"{ref} : « t » doit valoir 'm' (choix), 't' (saisie) ou 'w' (tracé)")
            if not q.get('q'): err(f"{ref} : énoncé vide")
            if not q.get('why'): warn(f"{ref} : explication « why » manquante")
            if q.get('t') == 'm':
                c = q.get('c') or []
                if len(c) < 4: err(f"{ref} : au moins 4 choix requis (la 1re valeur est la bonne réponse)")
                if len(set(c)) != len(c): err(f"{ref} : choix en double")
            if q.get('t') == 't':
                if not q.get('a'): err(f"{ref} : liste de réponses acceptées « a » manquante")
                if not q.get('show'): err(f"{ref} : réponse affichée « show » manquante")
            if q.get('t') == 'w' and not q.get('big'): err(f"{ref} : « big » (caractère à tracer) manquant")
            if cats:
                if not q.get('cat'): warn(f"{ref} : sans catégorie (absente des sous-menus)")
                elif q['cat'] not in cats: err(f"{ref} : catégorie inconnue « {q['cat']} »")
            sk = q.get('skill'); sk = [] if not sk else (sk if isinstance(sk, list) else [sk])
            for s in sk:
                used_skills.add(s)
                if dash and s not in dash_skills: err(f"{ref} : compétence « {s} » absente du tableau de bord")
            stats.setdefault(d['id'], {}).setdefault(q.get('cat', '—'), 0)
            stats[d['id']][q.get('cat', '—')] += 1
    for s in dash_skills - used_skills: warn(f"tableau de bord {d['id']} : « {s} » n'a aucune question associée")

dups = {i for i in all_ids if all_ids.count(i) > 1}
if dups: err("identifiants de questions en double : " + ", ".join(sorted(dups)))
retired = set(lock.get('retired', []))
missing = [i for i in lock['ids'] if i not in all_ids and i not in retired]
if missing: err("identifiants supprimés ou renommés (la progression serait perdue) : " + ", ".join(missing[:15]) + (" …" if len(missing) > 15 else ""))
new = [i for i in all_ids if i not in lock['ids']]
if new: warn(f"{len(new)} nouvel(le)s question(s) non enregistrée(s) dans ids.lock.json -> lance : python tools/validate.py --update-lock")

bids = [b['id'] for b in badges]
if len(set(bids)) != len(bids): err("badges : identifiants en double")
dash_groups = {}
for d in cfg['decks']:
    if d.get('dashboard'):
        dd = load('data/dashboards/' + d['dashboard'])
        if dd: dash_groups[d['id']] = {g['id'] for g in dd['groups']}
for b in badges:
    r = b.get('rule', {}); t = r.get('type')
    if t not in ('stat', 'distinct', 'decksPlayed', 'deckComplete', 'mastered'): err(f"badge {b.get('id')} : type de règle inconnu « {t} »")
    if t == 'stat' and not {'field', 'gte'} <= r.keys(): err(f"badge {b['id']} : « field » et « gte » requis")
    if t in ('distinct', 'mastered') and 'gte' not in r: err(f"badge {b['id']} : « gte » requis")
    for dk in ([r['deck']] if r.get('deck') else []) + r.get('decks', []):
        if dk not in deck_ids: err(f"badge {b['id']} : matière inconnue « {dk} »")
    if t == 'mastered':
        for g in r.get('groups', []):
            if g not in dash_groups.get(r.get('deck'), set()): err(f"badge {b['id']} : groupe de tableau de bord inconnu « {g} »")

for f in ['index.html', 'manifest.webmanifest', 'sw.js', 'css/theme.css', 'css/style.css', 'assets/hero.jpg',
          'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png']:
    if not (ROOT / f).exists(): err(f"fichier manquant : {f}")
load('manifest.webmanifest')

if '--update-lock' in sys.argv and not errors:
    lock['ids'] = lock['ids'] + [i for i in all_ids if i not in lock['ids']]
    (ROOT / 'data/ids.lock.json').write_text(json.dumps(lock, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"ids.lock.json mis à jour ({len(lock['ids'])} identifiants).")

print(f"{len(all_ids)} questions · {len(cfg['decks'])} matières · {len(cfg['levels'])} niveaux · {len(badges)} badges · version {cfg['version']}")
if '--stats' in sys.argv:
    for d, cs in stats.items():
        print(f"  {d} : " + ", ".join(f"{c}={n}" for c, n in cs.items()))
for w in warnings: print("  ⚠", w)
for e in errors: print("  ✖", e)
print("OK ✅" if not errors else f"{len(errors)} erreur(s) ❌")
sys.exit(1 if errors else 0)
