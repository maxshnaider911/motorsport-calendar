# APEX — Motorsport Calendar

**NEVER MISS THE APEX, NEVER MISS A RACE.**

[Open APEX](https://maxshnaider911.github.io/motorsport-calendar/)

APEX is an installable motorsport calendar PWA for following real-world Formula, endurance, GT and rally racing.

## Features

- Season 2027 calendar and upcoming race overview.
- Series, month, event type and search filters.
- Custom series visibility, saved locally.
- Championship, event and circuit details.
- Local favourites and calendar export.
- Dark and light themes with a mobile-first interface.
- Installable PWA with service-worker caching.

## Data

Calendar data is stored in `data/2027/events.json`. Event names use English where available. Dates and schedules can be provisional; consult the official event source.

## Development

```bash
python -m http.server 8000
python scripts/validate_data.py
```

Open `http://localhost:8000` for local development. The public site is hosted with GitHub Pages.

## Project structure

- `app.js` — application logic
- `index.html` — application shell
- `assets/` — branding and styles
- `data/` — motorsport data
- `scripts/` — validation and source monitoring
- `sw.js` — offline cache

Telegram bot development is separate from the production site.
