"""College honors and the draft: the targets behind src/engine/collegeTuning.ts and the college check.

python3 -I scripts/research-college.py [cache dir, default work/nflverse]

Wikipedia's award lists (Heisman, Davey O'Brien, Doak Walker, Biletnikoff, Mackey, Outland, Bednarik, Nagurski, Lou Groza)
for seasons 2010-2025 against nflverse `draft_picks.csv`: for each award, how many winners were in that year's draft (the
draft after the season) and the round they went in (undrafted counted), by position group; specialists' drafted share
from the draft file itself. A table that will not parse is printed as such and skipped (Wikipedia's layout changes), never
guessed. Consensus All-America selections come from each season's Wikipedia page (Name, Position, Year, School table); a year whose
table will not parse is printed and skipped. Spec: docs/superpowers/specs/2026-12-02-draft-class-season-design.md.
"""
import io
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

import pandas as pd

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'work/nflverse')
root.mkdir(parents=True, exist_ok=True)
picks_file = root / 'draft_picks.csv'
if not picks_file.exists():
    url = 'https://github.com/nflverse/nflverse-data/releases/download/draft_picks/draft_picks.csv'
    with urllib.request.urlopen(url, timeout=300) as r:
        picks_file.write_bytes(r.read())
picks = pd.read_csv(picks_file)

FIRST, LAST = 2010, 2025  # the award's season; the draft is the next spring
AWARDS = {
    'Player of the Year (Heisman)': 'List_of_Heisman_Trophy_winners',
    'Quarterback (Davey O\'Brien)': 'Davey_O%27Brien_Award',
    'Running back (Doak Walker)': 'Doak_Walker_Award',
    'Receiver (Biletnikoff)': 'Fred_Biletnikoff_Award',
    'Tight end (Mackey)': 'John_Mackey_Award',
    'Lineman (Outland)': 'Outland_Trophy',
    'Defense (Bednarik)': 'Chuck_Bednarik_Award',
    'Defense (Nagurski)': 'Bronko_Nagurski_Trophy',
    'Kicker (Lou Groza)': 'Lou_Groza_Award',
}


def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\[.*?\]|\(.*?\)|[^a-z ]', '', s)
    return re.sub(r'\b(jr|sr|ii|iii|iv)\b', '', s).split()
def key(s):
    t = norm(s)
    return ' '.join(t[:1] + t[-1:]) if t else ''


picks['k'] = picks.pfr_player_name.map(key)


def fetch(page):
    req = urllib.request.Request(f'https://en.wikipedia.org/wiki/{page}', headers={'User-Agent': 'afls-research'})
    for wait in (0, 5, 15, 40):  # Wikipedia answers 429 to a quick run of pages: wait and retry
        time.sleep(wait + 0.5)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    raise RuntimeError('rate limited')


def winners(page):
    """(season, player) rows from the page's winners table, or None."""
    try:
        tables = pd.read_html(io.StringIO(fetch(page)))
    except Exception as e:  # network or layout
        print(f'  {page}: could not read ({e})')
        return None
    for t in tables:
        t = t.copy()
        t.columns = [' '.join(map(str, c)) if isinstance(c, tuple) else str(c) for c in t.columns]
        cols = {c.lower(): c for c in t.columns}
        yc = next((cols[c] for c in cols if c in ('year', 'season')), None)
        pc = next((cols[c] for c in cols if c in ('winner', 'player', 'recipient', 'name')), None)
        if yc is None or pc is None or len(t) < 10:
            continue
        rows = []
        for y, p in zip(t[yc], t[pc]):
            m = re.match(r'(\d{4})', str(y))
            if m and FIRST <= int(m.group(1)) <= LAST:
                rows.append((int(m.group(1)), str(p)))
        if len(rows) >= 8:
            return rows
    print(f'  {page}: no winners table parsed')
    return None


def group(pos):
    return {'QB': 'QB', 'RB': 'RB', 'FB': 'RB', 'WR': 'WR/TE', 'TE': 'WR/TE', 'K': 'K/P', 'P': 'K/P', 'LS': 'K/P'}.get(
        pos, 'OL' if pos in ('T', 'G', 'C', 'OL', 'OT', 'OG') else 'defense' if pos else '?')


print('Award winners, seasons', FIRST, '-', LAST, 'against the next spring\'s draft (nflverse draft_picks).')
print('award | winners | drafted | round 1 | rounds 2-3 | rounds 4-7 | undrafted')
tot = {'n': 0, 'r1': 0}
for name, page in AWARDS.items():
    rows = winners(page)
    if not rows:
        continue
    n = r1 = r23 = r47 = und = 0
    for season, player in rows:
        hit = picks[(picks.season == season + 1) & (picks.k == key(player))]
        n += 1
        if hit.empty:
            und += 1
            continue
        rd = int(hit.iloc[0]['round'])
        r1 += rd == 1
        r23 += rd in (2, 3)
        r47 += rd >= 4
    # winners who were underclassmen or are still in school are 'undrafted' here: the share outside the class
    print(f'{name} | {n} | {n - und} | {r1} | {r23} | {r47} | {und}')

print()
print('Specialists in the draft (all picks 2010-2025 by position):')
for pos in ('K', 'P'):
    d = picks[(picks.season.between(FIRST + 1, LAST + 1)) & (picks.position == pos)]
    per = d.groupby('season').size()
    print(f'{pos}: {len(d)} drafted in {per.size} drafts, {len(d) / per.size:.1f} a year; '
          f'rounds {d["round"].value_counts().sort_index().to_dict()}')
print()
print('Share of each draft by round and position group (first round, all picks 2011-2026):')
d = picks[picks.season.between(FIRST + 1, LAST + 1)].copy()
d['g'] = d.position.map(group)
print(d[d['round'] == 1].groupby('g').size().to_string())


print()
print('Consensus All-Americans (Wikipedia, each season\'s selections) against the next spring\'s draft:')
print('class | selections | drafted | round 1 | rounds 1-2 | rounds 3-7 | not drafted')
rows = []
for season in range(FIRST, LAST + 1):
    try:
        tabs = pd.read_html(io.StringIO(fetch(f'{season}_College_Football_All-America_Team')))
    except Exception as e:
        print(f'  {season}: could not read ({e})')
        continue
    t = next((x for x in tabs if {'Name', 'Position', 'Year'} <= set(map(str, x.columns)) and len(x) >= 15), None)
    if t is None:
        print(f'  {season}: no selections table parsed')
        continue
    for nm, pos, yr in zip(t['Name'], t['Position'], t['Year']):
        hit = picks[(picks.season == season + 1) & (picks.k == key(str(nm).replace('*', '')))]
        rows.append((season, str(yr), str(pos), int(hit.iloc[0]['round']) if not hit.empty else 0))
cons = pd.DataFrame(rows, columns=['season', 'yr', 'pos', 'rd'])
for label, d in (('Seniors', cons[cons.yr.str.contains('Senior|Graduate')]), ('Underclassmen', cons[~cons.yr.str.contains('Senior|Graduate')]), ('All', cons)):
    dr = d[d.rd > 0]
    print(f'{label} | {len(d)} | {len(dr)} | {(dr.rd == 1).sum()} | {(dr.rd <= 2).sum()} | {(dr.rd >= 3).sum()} | {len(d) - len(dr)}')
print('Seasons parsed:', sorted(cons.season.unique().tolist()))
sp = cons[cons.pos.str.contains('Kicker|Punter|Placekicker', case=False)]
print(f'Kickers and punters among them: {len(sp)}, drafted {(sp.rd > 0).sum()}, by round {sp[sp.rd > 0].rd.value_counts().sort_index().to_dict()}')

print()
print('Final college season totals by position and draft round: NOT MEASURED. nflverse draft_picks carries pro stats only;')
print('college season stats need cfbfastR or Sports Reference, which this script does not fetch. See the note\'s gap list.')
