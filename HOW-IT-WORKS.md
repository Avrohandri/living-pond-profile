# Koi pond

The pond is drawn as a grid of short glyphs: each cell takes the colour of what lies there and turns to follow its form. The visual style takes cues from Living Pond by Lucentride Studio. All code here is original.

A GitHub Action counts all contributions since the account began and redraws `assets/koi-pond.svg` every day at 00:17 UTC.

## Tiers

| Contributions | Tier | Adds |
| --- | --- | --- |
| 0 | Still Water | Open water, drifting light |
| 1 | First Koi | Lily pads |
| 100 | River Stones | Mossy rocks, pebbles on the bed |
| 300 | Lotus Bloom | Lotus flowers |
| 600 | Stepping Stones | Stone path across the pond |
| 1,000 | Willow Shade | Willow fronds swaying over the water |
| 1,500 | Dragonfly | A dragonfly that hovers and rests |
| 2,200 | Red Bridge | Lacquered bridge |
| 3,000 | Sakura Drift | Cherry tree, falling petals |
| 4,000 | Legendary Pond | Night water, moon, fireflies, golden Kin Ryu |

## Koi

Each koi joins at its threshold and grows with every contribution after that.

1 Kohaku · 50 Chagoi · 150 Showa · 300 Sanke · 500 Tancho · 700 Asagi · 950 Yamabuki Ogon · 1,200 Shusui · 1,500 Hi Utsuri · 1,800 Kujaku · 2,100 Goshiki · 2,450 Platinum Ogon · 2,800 Butterfly Kohaku · 3,200 Kin Showa · 3,600 Ochiba · 4,000 Kin Ryu

## Commands

```bash
node scripts/build.mjs --user Avrohandri --count 1200   # render a given count
node scripts/build.mjs --user Avrohandri --preview      # preview/ with every tier and a slider
```

Private contributions: add a repository secret `KOI_TOKEN` (fine-grained token, read-only). Without it the Action uses `GITHUB_TOKEN` and counts public contributions plus private ones your profile already shows.
