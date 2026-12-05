# Vote API (Cloudflare Worker + D1)

Pages stay on GitHub Pages. Only `biacung.com/api/vote*` is handled by this Worker, which stores votes in the shared D1 database `biacung` (tables `votes` and `vote_tallies`; a new feature adds its own tables with a new file in `migrations/`).

| Path | What it does |
|---|---|
| `GET /api/vote/<poll>` | Live results: `{ status, total, counts, turnstile_site_key }` |
| `POST /api/vote/<poll>` | One vote: `{ device_id, option_id, other_text?, turnstile_token? }` → `201`, or `409` if this device already voted |

Polls are defined in `data/vote/<poll>.json` (shared by the page and the Worker). The page is `vote/<poll>/index.html`.

## Local development (no Cloudflare account needed)

```bash
npm start          # site on http://127.0.0.1:3000
npm run vote:dev   # API on http://localhost:8787, data in worker/dev/local-votes.sqlite
```

Open http://127.0.0.1:3000/vote/andersen-s500. On localhost the page calls port 8787.
Delete `worker/dev/local-votes.sqlite` to start over. Tests: `npm test` (`script/vote-worker.test.js`).

## First deploy

Run from `worker/`, logged in to the Cloudflare account that owns `biacung.com`:

```bash
npm install
npx wrangler login
npx wrangler d1 create biacung               # shared site DB; copy database_id into wrangler.toml
npx wrangler d1 migrations apply biacung --remote
openssl rand -hex 32 | npx wrangler secret put IP_SALT
npx wrangler deploy
curl https://biacung.com/api/vote/andersen-s500   # should return JSON with total 0
```

Deploy the Worker before pushing the page, otherwise the page shows "đang thử kết nối lại".

### Optional: Turnstile bot check

1. Cloudflare dashboard → Turnstile → Add widget, hostname `biacung.com`, mode Managed.
2. Put the site key in `wrangler.toml` → `TURNSTILE_SITE_KEY`.
3. `npx wrangler secret put TURNSTILE_SECRET` (the secret key), then `npx wrangler deploy`.

The page loads Turnstile only when the API returns a site key.

## Running a poll

- **Close a poll**: set `"status": "closed"` (or a `closes_at` time) in `data/vote/<poll>.json`, then push the site **and** run `npx wrangler deploy` (the Worker bundles the JSON at deploy time). Setting `closes_at` before the first deploy avoids this step.
- **Read "Khác" answers**:
  ```bash
  npx wrangler d1 execute biacung --remote --command \
    "SELECT other_text, COUNT(*) AS n FROM votes WHERE poll_id='andersen-s500' AND option_id='other' GROUP BY other_text ORDER BY n DESC"
  ```
- **Results by day**:
  ```bash
  npx wrangler d1 execute biacung --remote --command \
    "SELECT substr(created_at,1,10) AS day, option_id, COUNT(*) AS n FROM votes WHERE poll_id='andersen-s500' GROUP BY day, option_id"
  ```

## Free plan budget

Workers Free: 100,000 requests/day. D1 Free: 100,000 rows written and 5 million rows read per day.
One vote writes about 4 rows; reading results reads one row per option (from `vote_tallies`), never the whole `votes` table.
The page refreshes results every 10 seconds only while the tab is visible.
