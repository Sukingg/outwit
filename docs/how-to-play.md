# How to play

_Generated from the in-app rules by `npm run docs`. Edit the rules in `games/`, not here._

- [Lowest Unique](#lowest-unique) (2–8 players)
- [Memory Poker](#memory-poker) (2–4 players)
- [Sniper Hold'em](#sniper-holdem) (2–8 players)
- [Hit or Stay](#hit-or-stay) (2–8 players)
- [Poker](#poker) (2–8 players)
- [Wall Go](#wall-go) (2–4 players)
- [Clue Me Not](#clue-me-not) (2–8 players)
- [Equation Traffic Light](#equation-traffic-light) (1–2 players)
- [Tower of Equations](#tower-of-equations) (2–4 players)
- [Color Link](#color-link) (2 players)
- [Bananagrams](#bananagrams) (2–8 players)
- [Flag Memory](#flag-memory) (1–50 players)
- [Pattern Memory](#pattern-memory) (1–50 players)
- [Secret Hitler](#secret-hitler) (5–10 players)
- [Avalon](#avalon) (5–10 players)
- [Code Names](#code-names) (4–12 players)
- [Sushi Go](#sushi-go) (2–5 players)
- [Splendor](#splendor) (2–4 players)
- [Scout](#scout) (3–5 players)
- [Dixit](#dixit) (3–8 players)
- [Bridge](#bridge) (4 players)

## Lowest Unique

*2–8 players.* Show two number cards, then secretly play one. The lowest number nobody else played scores.

Everyone has cards **1–8**. Each round:

- **Reveal:** pick two cards from your hand. Everyone's pair is shown at once.
- **Play:** secretly play one of your two revealed cards.
- The **lowest number played by exactly one player** wins. That player scores the card's value and a victory token. If no number is unique, nobody scores.

Played cards are gone. The card you revealed but didn't play is **locked** next round. Every 6 rounds everyone gets a fresh 1–8 hand.

After 12 rounds the most points wins. Ties go to more victory tokens, then whoever won a round most recently.

<table><tr><td width="320" valign="top"><img src="../public/guide/lowest-unique-1.jpg" width="300" alt="Lowest Unique: Pick two cards to reveal."><br><sub>Pick two cards to reveal.</sub></td><td width="320" valign="top"><img src="../public/guide/lowest-unique-2.jpg" width="300" alt="Lowest Unique: Everyone’s pairs are shown. Now secretly play one."><br><sub>Everyone’s pairs are shown. Now secretly play one.</sub></td></tr></table>

## Memory Poker

*2–4 players.* Memorize 16 new cards every round in 20 seconds. Then build the best poker hand from cards you can no longer see.

Every round, a new **4×4 grid** of playing cards is shown face up for **20 seconds**. Then the cards are flipped and labelled **A–P**.

Then **three shared cards** are dealt face up and everyone secretly picks **two letters** from the grid. Your five-card hand is the three shared cards plus the two grid cards you picked.

You have **60 seconds** to pick. Players may pick the same letters. Miss the timer and you lose the round; if nobody picks, it's a draw.

Best poker hand wins the round and scores 1 point. Equal hands draw (suits never break ties). Picked cards are shown at the end of the round, then the next round starts with a new grid.

Most points after **5 rounds** wins. If the lead is tied, extra rounds are played until one player wins a round. Built for 1-on-1, but up to 4 can play.

Hand ranks: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.

<table><tr><td width="320" valign="top"><img src="../public/guide/memory-poker-1.jpg" width="300" alt="Memory Poker: Memorize the 16 cards."><br><sub>Memorize the 16 cards.</sub></td><td width="320" valign="top"><img src="../public/guide/memory-poker-2.jpg" width="300" alt="Memory Poker: Cards are face down. Pick two letters to join the shared cards."><br><sub>Cards are face down. Pick two letters to join the shared cards.</sub></td></tr></table>

## Sniper Hold'em

*2–8 players.* Hold'em with a twist: before the showdown, call out a hand to snipe it. A sniped hand is disqualified.

Cards are numbers **1–10**, four of each (no suits, so no flushes). You get **2 private cards**; there are **4 shared cards**. Your hand is the best 5 of those 6.

Hand ranks, best first: **Four of a kind, Full house, Straight, Three of a kind, Two pair, Pair, High card**.

- Everyone antes 1 chip. Two shared cards are shown. **Betting round.**
- The other two shared cards are shown. **Betting round.**
- **Sniping:** in turn, each player still in may name one exact hand, like "Straight to 8" or "Pair of 9s", or pass. Snipes are public.
- **Showdown:** any hand that matches **someone else’s** snipe is **disqualified**; your own snipe never hits you. The best remaining hand takes the pot. If every hand is sniped, the pot carries over.

A hand is named by its type and its key number: the four/three/pair number, the top of a straight, the higher pair, or the top card.

Betting is kept simple: you can never bet more than the shortest stack still in the hand, so there are no side pots. You start with 30 chips. The game ends after 12 hands or when one player has all the chips. Most chips wins.

<table><tr><td width="320" valign="top"><img src="../public/guide/sniper-holdem-1.jpg" width="300" alt="Sniper Hold'em: Bet on your two cards plus the shared ones."><br><sub>Bet on your two cards plus the shared ones.</sub></td><td width="320" valign="top"><img src="../public/guide/sniper-holdem-2.jpg" width="300" alt="Sniper Hold'em: Before the showdown, call out a hand to snipe."><br><sub>Before the showdown, call out a hand to snipe.</sub></td></tr></table>

## Hit or Stay

*2–8 players.* A dice roll sets the limit. Bet, draw, and get your total closest to it without going over. Last player with chips wins.

Everyone starts with **30 chips**. The deck has 35 cards: one 7, two 6s, three 5s, four 4s, five 3s, six 2s, seven 1s and **seven −1s**.

- **Ante.** Everyone pays the ante: 1 in rounds 1–2, 2 in rounds 3–4, and so on up to 8 in rounds 15–16, then 13, 18, 23… (+5 every two rounds). It never exceeds the smallest stack.
- **Limit.** An eight-sided die sets this round's limit: **5 to 12**.
- **Deal.** Everyone gets 3 cards and **shows one** of them. The other two stay hidden.
- **Betting.** Check, call, raise or fold, in turn. Nobody can bet more than the smallest stack still in, so there are no side pots.
- **Hit or stay.** In turn, take one more face-up card (hit) or stop (stay). Keep going round until everyone stays. You may hit even when over.
- **Betting** again, then the **showdown**.

**Showdown:** the total closest to the limit **without going over** takes the pot. Any hand over the limit loses to every hand at or under it; if everyone is over, the smallest overshoot wins. Equal totals: **more cards wins**. Still equal: split the pot.

At 0 chips you're out. **Last player standing wins.** Each turn has 30 seconds; run out and you check (or fold if you owe) or stay.

<table><tr><td width="320" valign="top"><img src="../public/guide/hit-stay-1.jpg" width="300" alt="Hit or Stay: Choose one of your three cards to show."><br><sub>Choose one of your three cards to show.</sub></td><td width="320" valign="top"><img src="../public/guide/hit-stay-2.jpg" width="300" alt="Hit or Stay: Hit for another card, or stay."><br><sub>Hit for another card, or stay.</sub></td></tr></table>

## Poker

*2–8 players.* No-limit Texas Hold'em with real chips. Bluff, raise and go all in. Most chips after 12 hands wins.

Everyone starts with **1000 chips**. You get **2 private cards**, and **5 shared cards** are turned over in stages. Your hand is the best 5 cards out of your 2 and the 5 shared ones.

Hand ranks, best first: **Straight flush, Four of a kind, Full house, Flush, Straight, Three of a kind, Two pair, One pair, High card**.

- The dealer button moves round. The two players after it post the **small and big blind** (forced bets). The blinds go up every 3 hands.
- **Pre-flop:** each player gets 2 cards, then betting starts with the player after the big blind.
- **Flop** (3 shared cards), **turn** (1 more) and **river** (the last one), each followed by a round of betting, starting left of the dealer.
- On your turn you can **fold** (give up the hand), **check** (bet nothing, if nobody has bet), **call** (match the bet), or **raise** (bet more). You can raise as much as you like, up to **all in**. A raise must be at least as big as the last raise.
- **Showdown:** if more than one player is left after the river, the best hand takes the pot. If everyone else folds, you win without showing your cards.

If you can't cover a bet you can go all in, and you can only win the part of the pot you matched. The rest forms a **side pot** for the others. Split pots share evenly.

The game is 12 hands, or until one player has all the chips. Most chips at the end wins. Out of chips means you're out.

<table><tr><td width="320" valign="top"><img src="../public/guide/poker-1.jpg" width="300" alt="Poker: Your two cards, the chips in the pot, and the betting so far."><br><sub>Your two cards, the chips in the pot, and the betting so far.</sub></td><td width="320" valign="top"><img src="../public/guide/poker-2.jpg" width="300" alt="Poker: Build a raise by tapping chips, or use Min, ½ pot, Pot and All in."><br><sub>Build a raise by tapping chips, or use Min, ½ pot, Pot and All in.</sub></td></tr></table>

## Wall Go

*2–4 players.* Move, then build a wall. Fence off the biggest territory before your rivals box you in.

A **7×7** board. Each player has **2 pieces**.

**Setup:** players take turns placing pieces on empty squares (snake order: 1, 2, 3, 3, 2, 1).

**Your turn:** pick one of your pieces and move it **0, 1 or 2 steps** up, down, left or right (you can turn in between). You can't pass through walls or other pieces. Then you **must build a wall** on one side of the square where that piece stopped.

A **region** is a group of squares connected without crossing walls. When a region holds only your pieces, it's yours. Once all your pieces are in your own regions you're done and your turns are skipped.

The game ends when no region is shared by two players. **Most squares in your regions wins**; ties go to the biggest single region.

<table><tr><td width="320" valign="top"><img src="../public/guide/wall-go-1.jpg" width="300" alt="Wall Go: Place your pieces to start."><br><sub>Place your pieces to start.</sub></td><td width="320" valign="top"><img src="../public/guide/wall-go-2.jpg" width="300" alt="Wall Go: Move, then build a wall. Fence off territory."><br><sub>Move, then build a wall. Fence off territory.</sub></td></tr></table>

## Clue Me Not

*2–8 players.* Say everything but the word. Every clue gets a closeness score; your friends try to guess your hidden word.

Everyone gets an **envelope of 5 words** and secretly picks one as their **Hidden Word** (round 2 uses another word from the same envelope).

Players take turns as the **clue-giver**:

- **Give clues** (2 minutes): up to 10 single words, one at a time. Any word is allowed, even a synonym. Each clue is scored for how close its meaning is to your word, and **everyone sees every clue and its score**. A clue at **75% or more** ends the clue phase at once.
- If no clue reaches 75% after 10 clues, 2 minutes, or when you stop early, **the computer adds its own strong clue** (95% or more), which often gives the word away.
- **Guess** (2 minutes): everyone else makes one guess. Guesses are revealed together.

Refused clues don't count: your word, its forms or derived words, and repeats.

**Scoring:** each player who guesses right scores **+1** and the word ends. If nobody does, the clue-giver scores **+1** and gets a second attempt (earlier clues stay on the board); nobody again gives **+2** more. **Round 2 doubles** all points.

Scores come from ConceptNet Numberbatch word vectors (CC BY-SA 4.0), plus a hand-written list of give-away words that score 96% or more. Guesses ignore capitals and plurals; a synonym is still wrong.

<table><tr><td width="320" valign="top"><img src="../public/guide/word-clue-1.jpg" width="300" alt="Clue Me Not: Pick the secret word you will give clues for."><br><sub>Pick the secret word you will give clues for.</sub></td><td width="320" valign="top"><img src="../public/guide/word-clue-2.jpg" width="300" alt="Clue Me Not: Everyone sees each clue and how close it is."><br><sub>Everyone sees each clue and how close it is.</sub></td></tr></table>

## Equation Traffic Light

*1–2 players.* Crack a secret equation with green, yellow and red lights. Race a friend, or play alone against the computer.

Each player writes a secret **8-character equation**, like `12+35=47` or `2^0+9=10`.

- Digits and **+ − × ÷ ^** on the left, exactly one **=**, and a single whole number on the right.
- Normal math order: ^ first, then × ÷, then + −. No leading zeros.

Then both players guess the other's equation **at the same time** each round. On **Simple** a guess can be any 8 characters and doesn't have to add up; on **Easy** every guess must be a true equation too; on **Hard** it's true equations of **9 characters** instead of 8. The host chooses before starting. Each character lights up:

🟩 **green**: right character, right spot · 🟨 **yellow**: in the equation, wrong spot · 🟥 **red**: not in the equation (or no more copies of it).

**On your own** it's like Wordle: the computer picks a true equation, and you have 8 guesses to find it. The same lights, and the same Simple, Easy and Hard settings.

With two players, the first to crack the other's equation wins. Both in the same round is a draw. After 12 rounds with no winner, it's a draw.

<table><tr><td width="320" valign="top"><img src="../public/guide/equation-light-1.jpg" width="300" alt="Equation Traffic Light: Write your secret equation."><br><sub>Write your secret equation.</sub></td><td width="320" valign="top"><img src="../public/guide/equation-light-2.jpg" width="300" alt="Equation Traffic Light: Green, yellow and red show how close each guess is."><br><sub>Green, yellow and red show how close each guess is.</sub></td></tr></table>

## Tower of Equations

*2–4 players.* Shuffle number and operator blocks into a tower worth the target. Bid the fewest moves, then prove it.

The table holds **9 blocks** in a few stacks: 3 **number** blocks (gold) and 6 **operator** blocks like +3, −2, ×5, ÷2. Everyone sees the same blocks, and the stacks carry over from round to round.

Each round shows a **target number** and a **tower height**. A tower has exactly that many blocks, a **number on top** and operators below it. It reads **from the top down**, with × and ÷ before + and −: a tower of 5, +3, ×2 is 5 + 3 × 2 = **11**. A division must come out whole.

**A move** lifts a block, with everything above it, onto another stack or an empty space. **Flipping** turns a bundle of 2 or more blocks upside down, which reverses its order. Each counts as one move.

- **Think** (2 minutes): play with the blocks on your own copy. When you've found a way, **call** how many moves it takes.
- **Undercut** (30 seconds after the first call): anyone can call a lower number.
- **Build** (60 seconds): the lowest caller must make the tower using no more moves than they called.

**Scoring:** the first caller scores **+1** for building it and **−1** if they can't. Someone who undercut scores **+2** or **−2**. A failed build is put back as it was. If nobody calls, nobody scores.

First to **3 points** wins, or the highest score after 12 rounds.

<table><tr><td width="320" valign="top"><img src="../public/guide/tower-of-equations-1.jpg" width="300" alt="Tower of Equations: Each round: a target number and a tower height. Work it out on your own copy."><br><sub>Each round: a target number and a tower height. Work it out on your own copy.</sub></td><td width="320" valign="top"><img src="../public/guide/tower-of-equations-2.jpg" width="300" alt="Tower of Equations: The lowest caller builds it in front of everyone."><br><sub>The lowest caller builds it in front of everyone.</sub></td></tr></table>

## Color Link

*2 players.* Take turns adding pairs of colored dots. Call "impossible" when the links can no longer all be drawn.

Each round starts with an empty board of a **random size and shape**. Gaps aren't squares: links can't pass through them. On your turn, either:

- **Place a pair:** put two dots of a new color on empty squares, or
- **Challenge:** claim your opponent's last placement made the board **impossible**.

The board is solvable if every pair can be linked by a path that goes up/down/left/right, is **at least 6 squares long** (counting both dots), and doesn't cross another path or run through another dot. Paths don't have to fill the board.

When challenged, the opponent has **3 minutes** to draw all the links. If they do, **they win the round**. If they can't (or give up), **the challenger wins**.

So place pairs that still work, but leave your opponent nowhere safe to go. If there's no room left for a pair, you must challenge. First to **2 rounds** wins.

<table><tr><td width="320" valign="top"><img src="../public/guide/color-link-1.jpg" width="300" alt="Color Link: Add a pair of dots, or challenge that the links can’t all be drawn."><br><sub>Add a pair of dots, or challenge that the links can’t all be drawn.</sub></td><td width="320" valign="top"><img src="../public/guide/color-link-2.jpg" width="300" alt="Color Link: When challenged, draw every link to prove it can be done."><br><sub>When challenged, draw every link to prove it can be done.</sub></td></tr></table>

## Bananagrams

*2–8 players.* A word race. Build your own crossword from letter tiles, and grab a new tile whenever someone finishes.

Everyone builds their **own crossword** from the same bag of letter tiles. Nobody waits for a turn: it's a race.

- Everyone starts with the same number of tiles (21 for up to 4 players, 15 for 5–6, 11 for 7–8).
- Place your tiles on your board so they **all join up** and every run of letters, across and down, is a real word.
- When all your tiles are used, tap **Peel**. If your board is right, **everyone takes one more tile** from the bag, and you all keep building. If a word isn't valid, you're told which one.
- Stuck with a hard letter? **Dump** it: put one tile back and take three. Rearranging your board is always allowed.

**Winning:** once the bag has fewer tiles than there are players, nobody can peel any more. The first player to use **every tile** in a valid board wins.

Words are checked against the ENABLE word list (public domain). Proper names and abbreviations aren't words.

<table><tr><td width="320" valign="top"><img src="../public/guide/bananagrams-1.jpg" width="300" alt="Bananagrams: Tap a tile, then a square, to build your own crossword."><br><sub>Tap a tile, then a square, to build your own crossword.</sub></td><td width="320" valign="top"><img src="../public/guide/bananagrams-2.jpg" width="300" alt="Bananagrams: Every word must be real. Place all your tiles, then Peel."><br><sub>Every word must be real. Place all your tiles, then Peel.</sub></td></tr></table>

## Flag Memory

*1–50 players.* Ten flags flash by, twice. Then spot the five that were among them in a grid of thirty.

Each round, **10 country flags** flash by on everyone’s phone, **one second each**. Then it all happens **again** with the same ten in a different order.

Next, a grid of **30 flags** appears. Only **5** of the ten you saw are in it; the other 25 are new. Tap the **5 you remember** and press Submit. You have 30 seconds, and everyone plays at once.

**Scoring:** one point for each correct flag, so up to 5 a round. Wrong taps cost nothing, but you only have 5 taps. Flags you picked but didn’t submit still count when time runs out.

**Perfect round bonus:** find **all 5** and you earn **1 extra point**, so a perfect round is worth 6. A sparkling ring appears around you, and there’s confetti for everyone.

After the last round, the highest total wins. The flags are the real ones (every country, not just the famous ones), so some of the look-alikes are cruel.

**On your own?** You can play solo too: your goal is a high score out of 30 (5 rounds) or 18 (3 rounds), and the best one on your phone is kept.

**High scores:** every finished **5-round** game can get on the shared top-ten list (tap **High scores** in the rules, or look at the end of a game). Only scores are shown, never names; your own entries say “You”.

<table><tr><td width="320" valign="top"><img src="../public/guide/flag-memory-1.jpg" width="300" alt="Flag Memory: Ten flags flash by, one second each, then the same ten again."><br><sub>Ten flags flash by, one second each, then the same ten again.</sub></td><td width="320" valign="top"><img src="../public/guide/flag-memory-2.jpg" width="300" alt="Flag Memory: Tap the five that were in it, then Submit."><br><sub>Tap the five that were in it, then Submit.</sub></td><td width="320" valign="top"><img src="../public/guide/flag-memory-3.jpg" width="300" alt="Flag Memory: See what was in the grid, and what everyone picked."><br><sub>See what was in the grid, and what everyone picked.</sub></td></tr></table>

## Pattern Memory

*1–50 players.* Ten patterns flash by, twice. Then spot the five that were among them in a grid of 25.

Each round, **10 patterns** flash by on everyone’s phone, **one second each**. Then it all happens **again** with the same ten in a different order.

Next, a **5 × 5 grid** of 25 patterns appears. Only **5** of the ten you saw are in it; the other 20 are new. Tap the **5 you remember** and press Submit. You have 30 seconds, and everyone plays at once.

**Scoring:** +1 for each correct pattern and **−1** for each wrong one, so a round is worth anywhere from −5 to +5. Patterns you picked but didn’t submit still count when time runs out.

**Perfect round bonus:** find **all 5** and you earn **1 extra point**, so a perfect round is worth 6. A sparkling ring appears around you, and there’s confetti for everyone.

After the last round, the highest total wins. Every pattern is made up on the spot, so you can’t have seen it before, and some of the wrong answers are near copies of ones you saw. Look at the shapes, not just the colours.

**On your own?** You can play solo too: your goal is a high score out of 30 (5 rounds) or 18 (3 rounds), and the best one on your phone is kept. Every wrong pick loses a point.

**High scores:** every finished **5-round** game can get on the shared top-ten list (tap **High scores** in the rules, or look at the end of a game). Only scores are shown, never names; your own entries say “You”.

<table><tr><td width="320" valign="top"><img src="../public/guide/pattern-memory-1.jpg" width="300" alt="Pattern Memory: Ten patterns flash by, one second each, then the same ten again."><br><sub>Ten patterns flash by, one second each, then the same ten again.</sub></td><td width="320" valign="top"><img src="../public/guide/pattern-memory-2.jpg" width="300" alt="Pattern Memory: Tap the five that were in it, then Submit."><br><sub>Tap the five that were in it, then Submit.</sub></td><td width="320" valign="top"><img src="../public/guide/pattern-memory-3.jpg" width="300" alt="Pattern Memory: See what was in the grid, and what everyone picked."><br><sub>See what was in the grid, and what everyone picked.</sub></td></tr></table>

## Secret Hitler

*5–10 players.* Liberals against hidden Fascists. Elect governments, pass policies, and work out who is lying.

Everyone gets a secret role: **Liberal**, **Fascist** or **Hitler**. With 5–6 players the Fascist and Hitler know each other; with 7+ Fascists know everyone on their side but Hitler doesn't.

**Each turn:** the President nominates a Chancellor and everyone votes. A majority of Ja elects them. The President draws 3 policies and discards 1; the Chancellor enacts 1 of the other 2.

The last elected Chancellor (and, with more than 5 alive, the last President) can't be nominated. Three failed governments in a row enact the top policy with no power.

Fascist policies unlock **presidential powers**: peek, investigate, special election, execution. After 5 Fascist policies the government may **veto**.

**Liberals win** with 5 Liberal policies or by executing Hitler. **Fascists win** with 6 Fascist policies, or if Hitler is elected Chancellor after 3 Fascist policies.

Adapted from Secret Hitler by Mike Boxleiter, Tommy Maranges and Max Temkin (secrethitler.com), CC BY-NC-SA 4.0.

<table><tr><td width="320" valign="top"><img src="../public/guide/secret-hitler-1.jpg" width="300" alt="Secret Hitler: The President nominates a Chancellor. Tap to peek at your role."><br><sub>The President nominates a Chancellor. Tap to peek at your role.</sub></td><td width="320" valign="top"><img src="../public/guide/secret-hitler-2.jpg" width="300" alt="Secret Hitler: Everyone votes on the pair."><br><sub>Everyone votes on the pair.</sub></td></tr></table>

## Avalon

*5–10 players.* Send trusted knights on quests while hidden traitors sabotage them. Protect Merlin.

Everyone is secretly **Good** or **Evil**. Good wins by completing 3 of 5 quests; Evil wins by failing 3.

**Each round** the leader proposes a team and everyone votes. A majority approves it; a tie rejects it. If 5 teams in a row are rejected, Evil wins.

Team members secretly play **Success** or **Fail**. Good players must play Success. One Fail sinks the quest, except quest 4 with 7+ players, which needs two.

If Good completes 3 quests, the **Assassin** gets one shot: name Merlin and Evil wins instead.

- **Merlin** sees Evil (except Mordred).
- **Percival** sees Merlin and Morgana, without knowing which is which.
- **Morgana** looks like Merlin to Percival.
- **Mordred** is hidden from Merlin.
- **Oberon** is Evil, but he and the other Evil players don't know each other.

<table><tr><td width="320" valign="top"><img src="../public/guide/avalon-1.jpg" width="300" alt="Avalon: The leader picks a team for the quest."><br><sub>The leader picks a team for the quest.</sub></td><td width="320" valign="top"><img src="../public/guide/avalon-2.jpg" width="300" alt="Avalon: Everyone approves or rejects the team."><br><sub>Everyone approves or rejects the team.</sub></td></tr></table>

## Code Names

*4–12 players.* Two teams, 25 words, one-word clues. Find your agents and never touch the assassin.

Two teams, each with one **spymaster** and at least one **operative**. The grid has 25 words. Only the spymasters see which are red agents, blue agents, bystanders, or the **assassin**. The team that starts has 9 agents, the other 8.

On your turn the spymaster gives **one word and a number**, e.g. `ocean 2`. The word can't be one on the board or part of one.

Operatives guess one word at a time, up to the number plus one. A number of 0 means no limit. You must guess at least once, then you may pass.

Your agent: keep going. A bystander or the other team's agent ends your turn. The **assassin** loses the game at once.

First team to find all its agents wins.

<table><tr><td width="320" valign="top"><img src="../public/guide/code-names-1.jpg" width="300" alt="Code Names: Operatives tap words that fit the clue."><br><sub>Operatives tap words that fit the clue.</sub></td><td width="320" valign="top"><img src="../public/guide/code-names-2.jpg" width="300" alt="Code Names: Only spymasters see which words are whose."><br><sub>Only spymasters see which words are whose.</sub></td></tr></table>

## Sushi Go

*2–5 players.* Pick one dish, pass the rest. Build the tastiest plate over three quick rounds.

Each turn everyone secretly picks **one card**, all are revealed together, and hands pass to the next player. Three rounds; the most points wins.

- **Tempura:** each pair 5. **Sashimi:** each set of three 10.
- **Dumplings:** 1, 3, 6, 10, 15 for one to five.
- **Maki rolls:** most scores 6, second 3 (ties split).
- **Nigiri:** egg 1, salmon 2, squid 3. **Wasabi** triples the next nigiri you take.
- **Chopsticks:** on a later turn take two cards, and the chopsticks go back into the hand.
- **Pudding** is kept to the end: most gets 6, fewest loses 6 (no penalty with 2 players).

<table><tr><td width="320" valign="top"><img src="../public/guide/sushi-go-1.jpg" width="300" alt="Sushi Go: Pick one card to keep. The rest get passed on."><br><sub>Pick one card to keep. The rest get passed on.</sub></td><td width="320" valign="top"><img src="../public/guide/sushi-go-2.jpg" width="300" alt="Sushi Go: Your plate builds up as hands go round."><br><sub>Your plate builds up as hands go round.</sub></td></tr></table>

## Splendor

*2–4 players.* Collect gems, buy cards that discount your next ones, and win over the nobles. First to 15.

On your turn do **one** of these:

- Take **3 gems of different colours**.
- Take **2 of one colour**, if that pile has at least 4.
- **Reserve** a card (up to 3) and take 1 gold, which stands in for any colour.
- **Buy** a card from the table or your reserve.

Each card you own gives a permanent **discount** of one gem of its colour. You may hold at most 10 tokens.

A **noble** (3 points) visits automatically once your cards meet its requirement, one per turn.

When someone reaches **15 points**, the round is finished. Most points wins; a tie goes to fewer cards.

<table><tr><td width="320" valign="top"><img src="../public/guide/splendor-1.jpg" width="300" alt="Splendor: Take gems, or tap a card to buy or reserve it."><br><sub>Take gems, or tap a card to buy or reserve it.</sub></td><td width="320" valign="top"><img src="../public/guide/splendor-2.jpg" width="300" alt="Splendor: Tap a card to buy or reserve it."><br><sub>Tap a card to buy or reserve it.</sub></td></tr></table>

## Scout

*3–5 players.* Your hand order is fixed. Show a stronger run or set, or scout a card to build one.

Each card has two numbers; the **big top one** counts. You **can't reorder** your hand. Before the round starts you may flip your whole hand once.

On your turn do one:

- **Show:** play **neighbouring** cards that make a set (same number) or a run (1-2-3 or 3-2-1) stronger than the one on the table. More cards wins, then a set beats a run, then the higher lowest number. You collect the beaten cards, 1 point each.
- **Scout:** take a card from either end of the table set, flip it if you like, and put it anywhere in your hand. The set's owner gets 1 point.
- **Scout & Show** (once per round): scout, then show straight away.

The round ends when someone empties their hand, or everyone else scouts and it's the set owner's turn again. Lose 1 point per card left in hand (the unbeaten owner doesn't). One round per player.

<table><tr><td width="320" valign="top"><img src="../public/guide/scout-1.jpg" width="300" alt="Scout: Check your hand. You may flip all of it once."><br><sub>Check your hand. You may flip all of it once.</sub></td><td width="320" valign="top"><img src="../public/guide/scout-2.jpg" width="300" alt="Scout: Show something stronger, or scout a card from the table."><br><sub>Show something stronger, or scout a card from the table.</sub></td></tr></table>

## Dixit

*3–8 players.* Give a dreamy clue for your picture. Be understood by some of your friends, but not all of them.

Everyone holds picture cards. Players take turns as the **storyteller**.

- The storyteller secretly picks a card and gives a **clue**: a word, a phrase, a song line, anything.
- Everyone else adds the card from their hand that fits the clue best (**two** cards each with 3 players).
- The cards are shuffled and shown. Everyone but the storyteller **votes** for the storyteller's card, never their own.

**Scoring:** if everyone or no one finds the storyteller's card, the storyteller gets nothing and everyone else gets 2. Otherwise the storyteller and each correct voter get 3. Each vote your own card attracts is worth 1 more (up to 3).

The first to **30 points** wins.

The host picks a card pack: **Dreams** (drawings made for Outwit), **Paintings** (public domain art from the Art Institute of Chicago and the Cleveland Museum of Art) or both, or a themed pack of public domain pictures: **Science plates**, **Engravings**, **Alchemy & stars**, **Labels**, **Strange places** and **Mosaics & frescoes**. **Everything** mixes them all. Tap **See what’s in each pack** in the lobby to look at sample cards first, and tick several packs to play with them together.

<table><tr><td width="320" valign="top"><img src="../public/guide/dixit-1.jpg" width="300" alt="Dixit: The storyteller picks a card and gives a clue."><br><sub>The storyteller picks a card and gives a clue.</sub></td><td width="320" valign="top"><img src="../public/guide/dixit-2.jpg" width="300" alt="Dixit: After the vote you see whose card was whose."><br><sub>After the vote you see whose card was whose.</sub></td></tr></table>

## Bridge

*4 players.* Classic trick-taking with a hidden partner. Win the bid, call a card, and find out who holds it as you play.

Four players, each for themselves at first. A standard 52-card deck, 13 cards each. The game is 4 deals, and the dealer moves on each time.

**Bidding.** Starting with the dealer, each player in turn passes or bids. A bid is a number of tricks above six (1 to 7) and a trump suit or no trump, and must beat the last bid: a higher number, or the same number in a higher strain (clubs, diamonds, hearts, spades, no trump). You may **double** anyone else's bid, and the bidder may **redouble**. The auction ends after three passes following a bid. If all four pass, the hand is thrown in and dealt again.

**Calling a partner.** The player who made the winning bid is the **declarer**. They name any one card of the 52, for example the ace of spades. Everyone is told the card, but not who holds it. Whoever holds it is the declarer's secret partner and privately sees "you are the partner". The other two players don't know. The declarer can't call a card from their own hand, so the partner is always one of the other three players.

**Play.** There is no dummy: everyone plays their own hand, and the declarer leads the first trick. You must **follow suit** if you can. The highest trump wins a trick, or the highest card of the suit led if no trump was played. The partner is revealed to everyone when the called card is played.

**Scoring** (nobody is vulnerable). The declarer and partner need the bid number plus six tricks between them. Contract tricks: 20 each in clubs or diamonds, 30 in hearts or spades, 40 then 30 each in no trump; doubled x2, redoubled x4. Making a contract also scores 300 for game (100 or more contract points) or 50 for a part-score, 500 for a small slam (6), 1000 for a grand slam (7), and 50 or 100 for making it doubled or redoubled. Overtricks score the trick value (100 each doubled, 200 redoubled). Each undertrick costs the declarer side 50, or doubled 100, then 200, 200, then 300 each (redoubled is twice that). The hand's points go to **each** player on the declarer side, and the defenders each score the same amount the other way, so a failed contract pays the defenders. Highest personal total after 4 deals wins; a tie is shared.

<table><tr><td width="320" valign="top"><img src="../public/guide/bridge-1.jpg" width="300" alt="Bridge: Bid for the contract. The highest bid wins and becomes the declarer."><br><sub>Bid for the contract. The highest bid wins and becomes the declarer.</sub></td><td width="320" valign="top"><img src="../public/guide/bridge-2.jpg" width="300" alt="Bridge: The declarer called a card. Whoever holds it is the secret partner, and stays hidden until it is played."><br><sub>The declarer called a card. Whoever holds it is the secret partner, and stays hidden until it is played.</sub></td></tr></table>
