---
name: design
description: Outwit's visual style and UX rules. Use before changing any screen, adding a game's UI, or editing public/style.css.
---

# Outwit design

A party-game host screen seen through frosted glass: loud colour behind, calm panels in front.

## Style
- Font: Outfit (500, 700, 800), chunky and round.
- Colour: use the variables in `public/style.css` (`--text`, `--muted`, `--panel`, `--line`, `--gold`, which is the pink action colour). Every screen must work in light and dark (`light-dark()`).
- One primary action per screen: `button.big`. Secondary: `.secondary` or `.ghost`. Quiet: `.link`.
- Each game has a small gradient icon, `.art-<id>`.
- Games are listed under category headings with a one-line description. The owner tried an app-icon grid and chose this list instead.

## Three styles
Players choose **Glass** (default), **Board game night** or **Sticker book** on their own device (`html[data-look]`, overrides in `public/styles-extra.css`). Build with the CSS variables so new screens follow, and check all three.

Player characters are 48 original SVG drawings in `public/avatars.js`, eight styles of six: use `avatar(ctx.lookOf(id))`. If you add characters or colours, update the counts in `lib/hub.js`. A new game needs a rule in `lib/winners.js` (unless it sets `this.winners`) and a title in `TITLES`.

## UX rules
- Phones first: 390px wide with no sideways scrolling; boards shrink to fit.
- Always say whose turn it is and what to do next, in one `UI.banner`.
- Secrets stay hidden until tapped (`UI.secret`). The host screen may be visible to the whole room.
- Tap to select, then a button to confirm, for anything that can't be undone.
- Destructive actions (end, restart, leave, execute) use `confirmDialog`.
- Never rely on colour alone: add a label or number.
- The page redraws about once a second. Keep selections in `ctx.local` and give inputs an `id` so typed text survives.
- Plain words. Error messages say what to do next.

## Check before calling it done
Look at screenshots at 390px and desktop width, not only test output. Faint boards, wrapped rows and junk text have all slipped past tests before.
