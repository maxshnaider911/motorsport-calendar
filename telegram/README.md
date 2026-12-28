# Telegram integration — isolated development

This directory exists only on the `telegram-dev` branch. It does not modify the production PWA, GitHub Pages workflow, service worker, or calendar data.

## Scope

- Cloudflare Worker webhook for a private Telegram bot.
- Commands: /start, /app, /next, /calendar, /weekend, /help.
- Reads the published calendar JSON only; never writes to the main site.
- No subscriptions or notifications are implemented yet.
- /calendar and /weekend currently open the same app URL; no deep linking is claimed.

## Secrets (never commit)

- BOT_TOKEN: Telegram bot token, stored only as a Cloudflare Worker secret.
- WEBHOOK_SECRET: a separate random secret for Telegram's webhook header.

## Deployment — manual, after review

1. Create a dedicated bot through BotFather. Do not share the token in chat or commit it.
2. Deploy only this Worker to a separate Cloudflare Worker project.
3. Add both secrets using the Cloudflare dashboard or Wrangler secrets.
4. Configure Telegram webhook to https://YOUR-WORKER.workers.dev/webhook with the same webhook secret.
5. Test /health and then send /start and /next to the bot.
6. Do not merge this branch into main or change GitHub Pages.

The Mini App opens the existing public site read-only from the bot's perspective. The main site remains independently available.
