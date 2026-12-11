# Development

## Run it locally

Needs Node.js 18 or newer.

```bash
npm install
npm start            # http://localhost:3000  (PORT=8080 npm start to change)
npm test             # bot-driven tests for every game + an HTTP room test
npm run docs         # rebuild docs/how-to-play.md from the in-app rules
npm run shots        # retake the how-to-play pictures (needs Google Chrome), then rebuild it
npm run build:preview  # dist/preview.html: single-file, one-screen (hot-seat) preview
```

Open it on a laptop or TV as the **host screen** and create a room. Friends scan the QR code (or type the 4-letter code) on their phones, enter a name and they're in. On the same Wi-Fi, use your computer's local IP instead of `localhost` so phones can reach it.

Optional environment variables (put them in your shell or a `.env` you load yourself; never commit keys):

| Variable | What it does |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or Vercel's `KV_REST_API_URL`, `KV_REST_API_TOKEN`) | Store rooms in Redis instead of memory. Required on Vercel. |

## Deploying on Vercel

The app is built for serverless hosting: there is no WebSocket server and no in-memory state in production. Phones talk to one function (`api/room.js`) over plain HTTP and poll about once a second; every room lives in Redis.

1. Import the repo in Vercel, or run `vercel --prod` from this folder (framework preset: **Other**, no build command; `vercel.json` already sets `public/` as the output and the `/room/:code` rewrite).
2. In the Vercel project, open **Storage → Marketplace → Upstash for Redis** and create a free database connected to the project. That adds the `KV_REST_API_URL` / `KV_REST_API_TOKEN` env vars automatically.
3. Clue Me Not needs no API key; its word vectors ship in `lib/data/`.
4. Deploy. The QR code uses whatever domain the host screen is on, so it works on the `*.vercel.app` URL or your own domain.

Rough running costs for a group of friends: Vercel Hobby and Upstash's free tier (500K commands/month) cover casual play; each phone checks for updates every couple of seconds while in a room, about 2 Redis commands a time, so a 6-player hour is roughly 30K Redis commands.

## Suggestions from players

The **Suggest a game to add** button saves to Redis (newest 500). Read them with `npm run suggestions` (needs the Vercel CLI, logged in).

## Admin page

`/admin` shows visits per device, visits per day and game suggestions. It needs an `ADMIN_KEY` environment variable (Production) as the password; without it the page stays closed. No IP addresses are stored.

## Layout

```
server.js            local server: static files + the same /api routes Vercel runs
api/room.js, api/qr.js   Vercel functions (thin wrappers over lib/)
lib/hub.js           rooms: create/join/poll/actions, locking, (de)serialising game state
lib/store.js         room storage: memory locally, Upstash Redis when configured
lib/judge.js         Clue Me Not scoring (word vectors in lib/data/)
lib/clues.js         Clue Me Not: the computer’s hand-written clues
games/*.js           one module per game: rules + server-side state (hidden info never leaves the server)
public/app.js        lobby, rooms, polling, QR join, shared UI helpers
public/games/*.js    one renderer per game
public/dixit/        the 84 Dixit pictures (credits in docs/dixit-art.md)
tools/*.js           suggestions reader, rules doc builder, single-file preview
test/run.js          bot-driven tests
```

Adding a game: add a module to `games/` and list it in `games/index.js`. It exports `{ id, name, order, minPlayers, maxPlayers, blurb, rules, create(players, opts), Class }`; the instance holds only plain data (it is saved to Redis between requests) and has `action(playerId, data)`, `view(playerId)`, and optionally `tick(now)` / `nextDeadline()` for timers. Add a renderer `GameUI[id] = (view, ctx) => element` in `public/games/` and a script tag in `index.html`.
```

To add a game, follow the [add-game skill](../.claude/skills/add-game/SKILL.md). For anything visual, see the [design skill](../.claude/skills/design/SKILL.md).

## Known limits

- A player who uses **Leave** mid-game ends that game. One who just closes the tab stalls games that wait on everyone; the host can restart without them.
- Polling means moves show up on other screens within about a second, not instantly.
- Without Redis configured, rooms live in the server's memory and vanish on restart.
