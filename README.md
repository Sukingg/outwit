# Outwit

Seven quick strategy and bluffing games to play with friends in the browser. One person makes a room, everyone joins with a 4-letter code or the invite link. No accounts. Inspired by game formats from reality game shows, with original names and art.

## Run it locally

Needs Node.js 18 or newer.

```bash
npm install
npm start            # http://localhost:3000  (PORT=8080 npm start to change)
npm test             # bot-driven tests for every game + an HTTP room test
npm run build:preview  # dist/preview.html: single-file, one-screen (hot-seat) preview
```

Open it on a laptop or TV as the **host screen** and create a room. Friends scan the QR code (or type the 4-letter code) on their phones, enter a name and they're in. On the same Wi-Fi, use your computer's local IP instead of `localhost` so phones can reach it.

Optional environment variables (put them in your shell or a `.env` you load yourself; never commit keys):

| Variable | What it does |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or Vercel's `KV_REST_API_URL`, `KV_REST_API_TOKEN`) | Store rooms in Redis instead of memory. Required on Vercel. |

## Deploying on Vercel

The app is built for serverless hosting: there is no WebSocket server and no in-memory state in production. Phones talk to one function (`api/room.js`) over plain HTTP and poll about once a second; every room lives in Redis.

1. Push this folder to a GitHub repo and import it in Vercel (framework preset: **Other**, no build command; `vercel.json` already sets `public/` as the output and the `/room/:code` rewrite).
2. In the Vercel project, open **Storage → Marketplace → Upstash for Redis** and create a free database connected to the project. That adds the `KV_REST_API_URL` / `KV_REST_API_TOKEN` env vars automatically.
3. Clue Me Not needs no API key; its word vectors ship in `lib/data/`.
4. Deploy. The QR code uses whatever domain the host screen is on, so it works on the `*.vercel.app` URL or your own domain.

Rough running costs for a group of friends: Vercel Hobby and Upstash's free tier (500K commands/month) cover casual play; each phone makes about one request a second while in a room, so a 6-player hour is roughly 45K Redis commands. The AI judge costs a fraction of a cent per game (see below).

## Suggestions from players

The **Suggest a game** button saves to Redis (newest 500). Read them with `npm run suggestions` (needs the Vercel CLI, logged in).

## Games

| Game | Players | Status |
|---|---|---|
| Lowest Unique | 2–8 | playable |
| Memory Poker | 2–4 | playable |
| Sniper Hold'em | 2–8 | playable |
| Hit or Stay | 2–8 | playable |
| Wall Go | 2–4 | playable |
| Clue Me Not (word clue game) | 2–8 | playable |
| Equation Traffic Light | 2 | playable |
| Color Link | 2 | playable |
| Secret Hitler | 5–10 | playable |
| Avalon | 5–10 | playable |
| Code Names | 4–12 | playable |
| Sushi Go | 2–5 | playable |
| Splendor | 2–4 | playable |
| Scout | 3–5 | playable |

Full rules are in the app (Rules button). Choices made where the original format was unclear or needed simplifying:

- **Lowest Unique**: cards 1–8, reveal two then secretly play one; the unplayed revealed card is locked next round; fresh hands every 6 rounds; 12 rounds. Winner scores the card's value plus a victory token (tiebreak).
- **Memory Poker** (Season 3 semi-final, structured after Mindverse's version): every round deals a new 4×4 grid of 16 cards, shown for 20 s (everyone can click "ready" to flip early), then labelled A–P face down. Then 3 shared cards are dealt and everyone picks 2 grid letters within 60 s; players may pick the same letters. Missing the timer loses the round, and if nobody picks it's a draw. Equal hands draw (suits never break ties). Most wins after 5 rounds; if the lead is tied, the tied leaders play sudden-death rounds until one wins a round. The show's match is 1v1; here 2–4 can play.
- **Sniper Hold'em**: number cards 1–10 ×4 (no suits, so no flushes). 2 hole + 4 shared cards, best 5. Ante 1, two betting rounds (after 2 and 4 shared cards), then each player still in may snipe one hand (type + key number), in turn and in public. Sniped hands are disqualified; if all are sniped the pot carries over. Bets are capped at the shortest stack in the hand so there are no side pots. 30 chips each, 12 hands.
- **Hit or Stay** (Season 3 main-match semi-final): 35-card deck (one 7, two 6s … seven 1s, seven −1s), 30 chips each. Each round a d8 sets the limit (5–12); everyone gets 3 cards and shows one; betting; then hit/stay in turn (hits face up, you may hit while over); betting again; showdown. Closest to the limit without going over wins; over-limit hands lose to all others, and if all are over the smallest overshoot wins; equal totals go to more cards, then split. Antes rise 1,1,2,2…8,8 then 13,18,23 (+5 every two rounds), capped at the smallest stack. Last player with chips wins. Choices made where sources differ: betting is capped at the smallest stack still in (no side pots, same as Sniper Hold'em), the deck is reshuffled every round, and every turn has a 30-second timer (check/fold or stay on timeout).
- **Wall Go**: 7×7 board, 2 pieces each, snake-order setup. Move one piece 0–2 steps, then build a wall on a side of its square. Ends when no region is shared by two players; most squares wins, tie goes to the largest single region. Players whose pieces are all sealed are skipped.
- **Clue Me Not** (the show's *Hidden Word*, structured after Mindverse's version): everyone gets an envelope of 5 words and secretly picks one at the start of each round (45s). Players then take turns as clue-giver: up to **10 one-word clues** in 2 minutes, each scored as a percentage and visible to everyone (scores under 15% show as `<15%`; a *Closest first* toggle sorts them). Any word is allowed, including synonyms; only the word itself, its forms or compounds, and repeats are refused, and refused clues don't count. A clue at **90%+** ends the clue phase at once; otherwise, after 10 clues, 2 minutes, or *Stop clues*, the computer adds its own strong clue. Then everyone else gets **one guess** in 2 minutes, revealed together. A correct guess scores +1 for each correct guesser and ends the word; if nobody gets it, the giver scores +1 and a second attempt follows with the same clues kept, and surviving that adds +2. Two rounds, round 2 double. Scores come from ConceptNet Numberbatch word vectors (the approach chainle.io uses), so they are free, repeatable and need no key; a word the vectors don't know is refused. The computer's own clue is the closest everyday word.
- **Equation Traffic Light**: 8-character equations with + − × ÷ ^ and one `=`, a whole number on the right, normal operator precedence. Secrets must be true; guesses can be any 8 of those characters. Both players guess at the same time each round (no first-mover advantage); same-round solve is a draw; 12-round limit.
- **Color Link**: a random board each round (12 sizes and shapes, up to 8 wide; gaps block links). Take turns placing a pair of same-colored dots, or challenge that the opponent's last placement made the board unsolvable. Solvable means every pair can be linked by non-crossing orthogonal paths of at least 6 squares. The challenged player has 3 minutes to draw the links in the app (the server checks them). Best of 3.

## Layout

```
server.js            local server: static files + the same /api routes Vercel runs
api/room.js, api/qr.js   Vercel functions (thin wrappers over lib/)
lib/hub.js           rooms: create/join/poll/actions, locking, (de)serialising game state
lib/store.js         room storage: memory locally, Upstash Redis when configured
lib/judge.js         Clue Me Not scoring (word vectors in lib/data/)
games/*.js           one module per game: rules + server-side state (hidden info never leaves the server)
public/app.js        lobby, rooms, polling, QR join, shared UI helpers
public/games/*.js    one renderer per game
test/run.js          bot-driven tests
```

Adding a game: add a module to `games/` and list it in `games/index.js`. It exports `{ id, name, order, minPlayers, maxPlayers, blurb, rules, create(players, opts), Class }`; the instance holds only plain data (it is saved to Redis between requests) and has `action(playerId, data)`, `view(playerId)`, and optionally `tick(now)` / `nextDeadline()` for timers. Add a renderer `GameUI[id] = (view, ctx) => element` in `public/games/` and a script tag in `index.html`.

## Known limits

- If a player leaves for good mid-game, games that wait on everyone (votes, simultaneous picks) stall; the host can end the game and restart without them.
- Polling means moves show up on other screens within about a second, not instantly.
- Without Redis configured, rooms live in the server's memory and vanish on restart.

## Credits

Secret Hitler is adapted from the game by Mike Boxleiter, Tommy Maranges and Max Temkin (secrethitler.com), licensed [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The adaptation here is shared under the same licence and is for non-commercial use only.

Clue Me Not's word vectors are derived from ConceptNet Numberbatch (CC BY-SA 4.0); see `lib/data/LICENSE.md`.
