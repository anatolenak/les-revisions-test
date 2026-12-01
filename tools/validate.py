#!/usr/bin/env python3
import json,sys,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
errors=[]
def load(p):
    try: return json.loads((ROOT/p).read_text(encoding='utf-8'))
    except Exception as e: errors.append(f"{p} : {e}"); return None
cfg=load('data/config.json'); badges=load('data/badges.json'); lock=load('data/ids.lock.json')
if not (cfg and badges is not None and lock): sys.exit("Erreur fatale.\n"+"\n".join(errors))
all_ids=[]
for d in cfg['decks']:
    for f in d.get('files') or [d.get('file')]:
        qs=load('data/decks/'+str(f))
        if qs is None: continue
        for q in qs:
            if not q.get('id'): errors.append(f"{f} : id manquant"); continue
            all_ids.append(q['id'])
            if q.get('t') not in ('m','t'): errors.append(f"{f} #{q['id']} : t invalide")
            if q.get('t')=='m' and len(set(q.get('c',[])))<4: errors.append(f"{f} #{q['id']} : moins de 4 choix")
            if q.get('t')=='t' and not q.get('a'): errors.append(f"{f} #{q['id']} : réponses manquantes")
dups={i for i in all_ids if all_ids.count(i)>1}
if dups: errors.append("ids en double : "+", ".join(sorted(dups)))
missing=[i for i in lock['ids'] if i not in all_ids]
if missing: errors.append("ids manquants : "+", ".join(missing[:10]))
print(f"{len(all_ids)} questions · {len(cfg['decks'])} matières · {len(badges)} badges · version {cfg['version']}")
for e in errors: print("  ✖",e)
print("OK ✅" if not errors else f"{len(errors)} erreur(s) ❌")
sys.exit(1 if errors else 0)
