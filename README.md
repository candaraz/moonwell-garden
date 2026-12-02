# Moonwell Garden

[![Competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/candaraz/moonwell-garden/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

Moonwell Garden is a ten-day night gardening game about making the most of a short season. Six raised beds sit under a moon that ripens from crescent to full; water carries through two nights, soil fertility falls with every harvest and changes what a crop pays, and four original crops ripen on different schedules — quick Dewpeas, valuable Emberroots that reward early planting, Moonbells that pay a full-moon bonus, and steady Sunmelons. The garden's twist is the Moonwell: spend one of three moonwater drops to charge the can, then water a crop to grow it a whole night in an instant, leaving glowing moonlit soil. The Harvest Festival on Day 10 pays +40%, so what you plant now always competes with what the season rewards.

## How to play

- **Enter** (or click the button) starts the season. **1 / 2 / 3** choose the hand, watering can or seed pouch; click a bed to use the current tool.
- Click a seed card to select it, then click an empty bed to plant. Watered soil stays damp for **two days**, so one watering can feed two nights of growth.
- Press **F** to fill the can with moonwater, then water a crop to advance it one whole night instantly.
- **Space / E** ends the day. Crops in damp soil grow overnight, then a short dawn report shows what changed.
- Harvest ripe crops with the hand; coins and the harvest basket rise immediately. Soil fertility drops, so plan the next planting.
- The calendar marks the full moon on Day 8 and the Harvest Festival on Day 10 (+40% on every harvest). Press **R** at the season summary to play again.

## Running it

The game is plain static files with no build step and no network requests. From this repository:

```sh
node serve.ts
```

Then open <http://localhost:8080>. To hand the entry in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Every sound is synthesized with WebAudio, and every plant, panel and drop is drawn with canvas code in `game/src/`.
