#!/usr/bin/env python3
"""Check official calendar pages for reachability and content changes.
This monitor intentionally does NOT rewrite calendar data until each parser is
fixture-tested, because a false positive could corrupt the shared calendar.
"""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from datetime import datetime, timezone
import hashlib, json, sys
ROOT=Path(__file__).resolve().parents[1]
source_file=ROOT/'data/sources.json'; state_file=ROOT/'data/source-state.json'
sources=json.loads(source_file.read_text(encoding='utf-8'))['sources']
state=json.loads(state_file.read_text(encoding='utf-8')) if state_file.exists() else {"pages":{}}
now=datetime.now(timezone.utc).isoformat(timespec='seconds')
for src in sources:
    sid=src['id']; old=state['pages'].get(sid,{})
    try:
        req=Request(src['url'],headers={'User-Agent':'MotorsportCalendar/0.1 (+calendar-source-check; contact: project-maintainer)'})
        with urlopen(req,timeout=25) as response:
            body=response.read(3_000_000); status=response.status; content_type=response.headers.get('Content-Type','')
        digest=hashlib.sha256(body).hexdigest(); changed=bool(old.get('sha256') and old['sha256']!=digest)
        state['pages'][sid]={"url":src['url'],"checkedAt":now,"httpStatus":status,"contentType":content_type,"sha256":digest,"changedSinceLastCheck":changed,"lastChangeDetectedAt":now if changed else old.get('lastChangeDetectedAt')}
        print(f'{sid}: HTTP {status}; changed={changed}; sha256={digest[:12]}')
    except (HTTPError,URLError,TimeoutError,OSError) as exc:
        state['pages'][sid]={**old,"url":src['url'],"checkedAt":now,"error":str(exc)}
        print(f'{sid}: CHECK FAILED: {exc}')
state['updatedAt']=now
state_file.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
# A failed source check is reported, but the event database is left untouched.
if any('error' in state['pages'].get(s['id'],{}) for s in sources):
    print('WARNING: One or more official pages could not be checked. Existing data kept.')
