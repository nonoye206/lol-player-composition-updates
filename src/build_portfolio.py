"""Build the offline portfolio from the published study tables."""
import csv, json, re
from pathlib import Path
from collections import defaultdict, Counter

root = Path(__file__).resolve().parents[1]
def rows(path):
    with (root/path).open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)

notes = {}
for line in (root/'data/balance_notes.txt').read_text(encoding='utf-8-sig').splitlines():
    name, zh, changes = line.split(' ', 2)
    for item in re.split(r' (?=\d+:)', changes):
        number, note = item.split(':')
        notes[f'{name}|16.{number}'] = (zh, note)

official = {r['event_id']:r for r in rows('data/official_changed_champion_patch_table.csv')}
groups = defaultdict(Counter)
players = {}
for r in rows('results/rq3/rq3_match_analysis.csv'):
    if r['experience_eligible_100']=='True':
        k = r['event_id'], r['period'], r['player_id']
        if k not in players or int(r['prior_champion_count_100']) < int(players[k]['prior_champion_count_100']):
            players[k] = r
for r in players.values():
    groups[r['event_id'],r['period']].update([r['rank_stratum'],r['familiarity_group_100'],r['primary_role']])

events = []
for r in rows('results/rq3/rq3_event_performance.csv'):
    if r['higher_support_view']!='True':
        continue
    key = r['event_id']
    zh,note = notes[key]
    assert (root/'art'/f"{r['champion']}.jpg").exists()
    event = dict(name=r['champion'],zh=zh,note=note,patch=official[key]['riot_patch'],
                 prev=str(int(r['pre_patch'].split('.')[0])+10)+'.'+r['pre_patch'].split('.')[1],
                 url=official[key]['source_url'])
    for p in ['pre','post']:
        c = groups[key,p]
        counts = [c[x] for x in 'observed_new limited_1_4 established_5plus GOLD PLATINUM EMERALD DIAMOND MASTER+ TOP JUNGLE MIDDLE BOTTOM UTILITY'.split()]
        users=int(r[f'eligible_{p}_users'])
        assert sum(counts[:3])==sum(counts[3:8])==sum(counts[8:])==users,(key,p,c,users)
        event[p] = dict(users=users,counts=counts,n=int(r[f'eligible_{p}_matches']),
                        wins=int(r[f'eligible_{p}_wins']),raw=float(r[f'raw_{p}_win_rate'])*100,
                        std=float(r['standardized_'+p])*100,all=float(r[f'raw_all_{p}_win_rate'])*100)
    events.append(event)
assert len(events)==len(notes)==97
(root/'events.js').write_text('const events = '+json.dumps(events,ensure_ascii=False,indent=1)+';\n',encoding='utf8')

import base64

def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

gallery = {p.stem:'data:image/jpeg;base64,'+encode(p) for p in sorted((root/'art').glob('*.jpg'))}
page = (root/'index.html').read_text(encoding='utf8')
page = page.replace('<link rel="stylesheet" href="style.css">', '<style>'+(root/'style.css').read_text(encoding='utf8')+'</style>')
page = page.replace('<script src="events.js"></script>', '<script>window.gallery='+json.dumps(gallery)+';\n'+(root/'events.js').read_text(encoding='utf8')+'</script>')
page = page.replace('<script src="app.js"></script>', '<script>'+(root/'app.js').read_text(encoding='utf8')+'</script>')
page = page.replace('<a href="README.md" target="_blank">研究说明 ↗</a>', '')
table = 'results/rq3/rq3_event_performance.csv'
page = page.replace(table+'" download', 'data:text/csv;base64,'+encode(root/table)+'" download="rq3_event_performance.csv"')
(root/'BalanceLab.html').write_text(page,encoding='utf8')
