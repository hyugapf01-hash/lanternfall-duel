# lanternfall-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hyugapf01-hash/lanternfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hyugapf01-hash/lanternfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lanternfall Duel** is a one-on-one card battler against **The Keeper**, played on a night-market table lit by four suits of lantern-spirits: ▲ Ember, ● Tide, ◆ Thorn, and ★ Star — each told apart by colour *and* shape, so every card reads at a glance. Both heroes start at ♥ 30, mana grows 1 → 8 and refills each turn, and 24 original spirits (Cinder Imps, Moon Jellies, the Verdant Queen, the Last Lantern…) fight with Guard, Swift, Ward, Spark, Drain, and Surge.

Two combos drive every decision. **Chain:** play a card whose suit matches the previous card you played this turn and it arrives +1/+1, with Star wild — sequence your hand to build a bonfire. **Counter:** Ember burns Thorn, Thorn drinks Tide, Tide douses Ember, worth +1 damage in a clash, so trades are never just arithmetic. The Keeper plays readable, telegraphed turns — an intent line always tells you what it holds and threatens — and the table answers with lunging attacks, floating damage numbers, chain banners, synthesized WebAudio chimes, and a rain of lanterns when you win. Full keyboard play, a one-time opening redraw, help overlay, mute, and a saved best record included. Everything is DOM + procedural SVG: no images, no libraries, no network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Controls: click a hand card then click again (or keys 1–7 + Enter) to play, click a glowing minion then a target to attack (arrows cycle targets), E end turn, H help, M mute, R restart on end screens.

## Files

- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes the dossier
- `game/` — the playable game, static files only (`game/index.html` + stylesheet + ES modules in `game/src/`: config, cards, state, ai, render, effects, audio, input, shots, main)
- `screenshots/` — real renders of the game in a browser
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT
- `.makefun/owner.json` — payout wallet claim

---

<sub>Entered on [make.fun](https://make.fun/?ref=xj0pp6s9&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
