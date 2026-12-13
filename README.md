# Outwit

**▶ Play it now: [outwit-club.vercel.app](https://outwit-club.vercel.app)**

Party games of bluffing, memory, logic and hidden roles. One person makes a room, friends join on their phones with a QR code or 4-letter code.

A free, non-commercial fan project, not affiliated with or endorsed by any game publisher or TV show.

## Why I made this

I've watched a lot of game shows, and many of the games in them aren't available to play anywhere online. I wanted to play them with friends instead of just watching, so I rebuilt them from how they're described. Many of the board and card games I like are also hard to play online unless everyone owns the box and sits at the same table. Here all you need is a phone and a room code.

<p>
  <img src="docs/screenshots/home.png" alt="Home screen: your character, join or host a room" width="200">
  <img src="docs/screenshots/characters.png" alt="Picking one of 48 characters" width="200">
  <img src="docs/screenshots/room.png" alt="Room lobby with a QR code and players" width="200">
  <img src="docs/screenshots/game.png" alt="A round of Dixit on a phone" width="200">
</p>

Switch the look with the 🎨 button: Glass (above), Board game night or Sticker book.

<p>
  <img src="docs/screenshots/style-board.png" alt="Board game night style" width="200">
  <img src="docs/screenshots/style-sticker.png" alt="Sticker book style" width="200">
</p>

## Docs

- [How to play](docs/how-to-play.md): the games and their rules
- [Development](docs/development.md): run it locally, deploy it, project layout
- [Game design notes](docs/game-design-notes.md): choices made when adapting each game
- Claude Code skills: [add a game](.claude/skills/add-game/SKILL.md) and [design](.claude/skills/design/SKILL.md)

## Credits

Dixit has several card packs, none of them the published game's cards: public domain (CC0) paintings from the Art Institute of Chicago and the Cleveland Museum of Art, drawings made for Outwit, and themed packs of public domain plates, engravings, manuscripts, labels, photographs and mosaics from the Cleveland Museum of Art and Wikimedia Commons; see [docs/dixit-art.md](docs/dixit-art.md) for every card's source and licence.

Secret Hitler is adapted from the game by Mike Boxleiter, Tommy Maranges and Max Temkin (secrethitler.com), licensed [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The adaptation here is shared under the same licence and is for non-commercial use only.

Flag Memory's flag pictures are from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence, copy in `public/flags/LICENSE.txt`).

Clue Me Not's word vectors are derived from ConceptNet Numberbatch (CC BY-SA 4.0); see `lib/data/LICENSE.md`.
