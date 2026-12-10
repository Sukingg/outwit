---
name: add-game
description: Add a new game to Outwit, or change an existing game's rules. Use when asked to add a game, a variant, or a rule change.
---

# Adding a game

Copy the closest existing game: `lowest-unique` (everyone picks at once), `splendor` (turns), `avalon` (hidden roles), `code-names` (teams).

## 1. Settle the rules first
Write down player count, turn order, how it ends and how ties break. If the user didn't say and it changes how the game plays, ask. Don't copy a publisher's art or rules text; write your own. Tell the user if the name is a trademark.

## 2. Server: `games/<id>.js`
Export `{ id, name, order, minPlayers, maxPlayers, blurb, rules, create(players, opts) }` and set `module.exports.Class`.

- The instance is saved to Redis between requests: keep **plain data** only (arrays, objects, Sets). No functions or class instances as fields.
- `action(playerId, data)`: validate everything with `assert(cond, 'message the player will see')`. A refused move must change nothing, so work it out before mutating.
- `view(playerId)`: the **only** thing a phone sees. Never include another player's hand, role or pick. A spectator id must get no secrets.
- Set `phase = 'over'` when the game ends (Leave and Restart rely on it).
- Timers: `tick(now)` and `nextDeadline()`; send `deadlineIn` (milliseconds) in the view.
- `rules` is short HTML (`p`, `ul`, `li`, `b`, `code`). It is shown in the app and generates the docs.

## 3. Screen: `public/games/<id>.js`
`GameUI['<id>'] = (v, ctx) => element`. `ctx` has `me`, `nameOf(id)`, `send(action)`, `local` (survives redraws), `rerender()`.

- Build with `h()`. Use `UI.banner`, `UI.scoreboard`, `UI.chips`, `UI.secret`, `UI.countdown`.
- **Gotcha:** `element.append(array)` or `append(null)` prints `[object HTMLButtonElement]` or `null`. Spread arrays, or pass them as children to `h()`.
- Follow the [design skill](../design/SKILL.md).

## 4. Wire it in
- `games/index.js`: add the `require`
- `public/index.html`: add the script tag
- `lib/winners.js`: set `this.winners` or add a rule; add a winner title to `TITLES` in `public/app.js`
- `public/app.js`: add the id to `CATEGORIES`
- `public/style.css`: add `.art-<id>` and `.art-<id>::after`
- Add its step-by-step guide to `public/guides.js` and a scene to `tools/rule-shots.js`, then run `npm run shots`

## 5. Check it
- In `test/run.js`, add hundreds of random-bot games that must finish, an invariant (cards or tokens are never lost), a hidden-information check, and a test per tricky rule. Run `npm test`.
- `npm start`, then play a round in two windows (normal and incognito). Check at phone width (390px) and desktop, including the **How to play** guide.

## 6. Publish
`vercel --prod` changes the live site. Ask before running it.
