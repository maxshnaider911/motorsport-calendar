#!/usr/bin/env python3
"""Validate the static database before deployment; does not rewrite user data."""
import json, re, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def load(rel): return json.loads((ROOT/rel).read_text(encoding='utf-8'))
errors=[]
try:
    series_data=load('data/series.json'); events_data=load('data/2027/events.json'); sources_data=load('data/sources.json'); tracks_data=load('data/tracks.json'); covers_data=load('data/series-covers.json'); guides_data=load('data/series-guides.json'); results_data=load('data/results.json')
    series=series_data['series']; events=events_data['events']; tracks=tracks_data['tracks']; covers=covers_data['covers']; guides=guides_data['guides']; results=results_data['results']; ids={s['id'] for s in series}; track_names={name for t in tracks for name in [t['name'], *t.get('aliases', [])]}
    if len(ids)!=len(series): errors.append('Duplicate series IDs')
    track_ids={t['id'] for t in tracks}
    if len(track_ids)!=len(tracks): errors.append('Duplicate track IDs')
    for label, rows in [('cover', covers), ('guide', guides), ('results', results)]:
        related_ids=[x.get('seriesId') for x in rows]
        if len(related_ids)!=len(set(related_ids)): errors.append(f'Duplicate {label} series IDs')
        for sid in related_ids:
            if sid not in ids: errors.append(f'{label}: unknown series {sid}')
        for sid in ids-set(related_ids): errors.append(f'{label}: missing series {sid}')
    event_ids=set()
    for i,e in enumerate(events,1):
        where=f'event #{i} ({e.get("id")})'
        if e['id'] in event_ids: errors.append(f'{where}: duplicate event ID')
        event_ids.add(e['id'])
        if e['startDate']>e['endDate']: errors.append(f'{where}: startDate after endDate')
        if e.get('circuit') not in track_names: errors.append(f'{where}: circuit has no track profile')
        if not e['seriesIds']: errors.append(f'{where}: no seriesIds')
        for sid in e['seriesIds']:
            if sid not in ids: errors.append(f'{where}: unknown series {sid}')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',e['startDate']) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',e['endDate']): errors.append(f'{where}: invalid ISO date')
    for s in series:
        if s['updateMode']=='automatic' and s['id'] not in {sid for e in events for sid in e['seriesIds']}:
            errors.append(f'series {s["id"]}: automatic series has no calendar events')
    if errors:
        print('\n'.join('ERROR: '+x for x in errors));sys.exit(1)
    print(f'OK: {len(series)} series, {len(events)} events, {len(tracks)} track profiles, {len(covers)} cover images, {len(guides)} series guides, {len(results)} result pages, {len(sources_data["sources"])} source definitions.')
except Exception as exc:
    print(f'ERROR: {exc}');sys.exit(1)
