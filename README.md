# Emberfall — a card duel in three suits

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/chouuu12/emberfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/chouuu12/emberfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original turn-based card game built for the
[make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).
No libraries, no network, no image or audio files: plain HTML, CSS and
ES modules under `game/`, with every sound synthesised by WebAudio.

## How to play

You duel three Wardens in sequence. Each Warden's hand lies **face-up**
on the table and its next move is announced as an **Intent** before you
play, so every turn is about reading and countering it.

- **Energy:** you start each turn with 3. Cards cost 0–3.
- **Three suits, told apart by colour and shape:** ▲ Ember (orange,
  strikes hard), ● Tide (blue, draws and mends), ◆ Thorn (green,
  guards and drains).
- **Chain:** play the same suit twice in a row and each link adds +2
  power to the next card of that suit.
- **Triad:** play one Ember, one Tide and one Thorn in a single turn
  for a 6-damage burst and a drawn card.
- **Kindle:** burn a card from your hand for +1 Energy when the perfect
  play is one short.
- **Guard** soaks damage before life; **Pierce** ignores Guard.
- Beat a Warden and draft 1 of 3 new cards into your deck. Beat all
  three to win; fall to any of them and the duel is lost. Both the
  victory screen and the defeat screen are in the game (screenshots
  `3-victory.jpg` and `4-defeat.jpg`).
- Three difficulties: Story, Standard, Brutal.

Controls: click a card or press **1–8** to play it, **Enter** ends the
turn (and draws back up to five), **K** arms Kindle mode, **Esc** cancels.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot scenes of real game states: `/?shot=title`, `/?shot=table`,
`/?shot=victory`, `/?shot=defeat`.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The page shell |
| `game/src/cards.js` | The three suits and every card definition |
| `game/src/rules.js` | Chains, the Triad, Guard, effect previews, scoring |
| `game/src/state.js` | Duel state, Wardens, decks, drawing |
| `game/src/ai.js` | The Warden's brain: face-up hand and announced Intent |
| `game/src/render.js` | Title, table, draft, victory and defeat screens |
| `game/src/input.js` | Mouse and keyboard controls |
| `game/src/audio.js` | Synthesised WebAudio sounds |
| `game/src/main.js` | Turn flow: play, kindle, end turn, win/lose |
| `game/src/style.css` | The table, cards and animations |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier builder, unchanged |

MIT licensed. All names, art (CSS shapes) and sounds are original.
