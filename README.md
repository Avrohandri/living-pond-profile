<h1 align="center">Living Pond Profile</h1>

<p align="center">
  <img src="assets/koi-pond.svg" alt="An animated koi pond drawn as a grid of glyphs. More GitHub contributions bring more koi, bigger koi, and new decorations." width="100%">
</p>

<p align="center">
  A koi pond for your GitHub profile that grows with your contributions.<br>
  Made by <a href="https://github.com/Avrohandri">Faisol Rukmana (@Avrohandri)</a>.
</p>

## What it does

A GitHub Action counts every contribution you have made since your account began. Once a day it redraws an animated SVG pond from that number and commits it. You show the SVG in your profile README.

- **More contributions, more koi.** Sixteen varieties join one by one, from a single Kohaku at 1 contribution to the golden Kin Ryu at 4,000.
- **Koi keep growing.** Each koi grows with every contribution after it arrives, so your first koi is always the biggest.
- **The pond changes as you climb.** Ten tiers add lily pads, stones, lotus, willow, a dragonfly, a red bridge, sakura and finally a moonlit night.
- **Everything moves.** Koi swim and flick their tails, light sweeps across the water, ripples spread, petals fall and fireflies drift. The SVG runs no JavaScript, so it plays inside a GitHub README.
- **The same number always draws the same pond.** The Action commits only when your count changes.

The pond is drawn as a grid of small glyphs. Each cell takes the colour of what lies beneath it and turns to follow its form: dashes for deep water, dots for light, rounded squares for lily pads. Koi are painted smoothly and seen through a fixed grid of dots, so a swimming koi lights up cell by cell.

## Tiers

| Contributions | Tier | Adds |
| --- | --- | --- |
| 0 | Still Water | Open water, drifting light |
| 1 | First Koi | Lily pads |
| 100 | River Stones | Mossy rocks, pebbles on the bed |
| 300 | Lotus Bloom | Lotus flowers |
| 600 | Stepping Stones | A stone path across the pond |
| 1,000 | Willow Shade | Willow fronds swaying over the water |
| 1,500 | Dragonfly | A dragonfly that hovers and rests |
| 2,200 | Red Bridge | A lacquered bridge |
| 3,000 | Sakura Drift | A cherry tree and falling petals |
| 4,000 | Legendary Pond | Night water, moonlight, fireflies, the golden Kin Ryu |

## Koi

| Contributions | Koi |
| --- | --- |
| 1 | Kohaku |
| 50 | Chagoi |
| 150 | Showa |
| 300 | Sanke |
| 500 | Tancho |
| 700 | Asagi |
| 950 | Yamabuki Ogon |
| 1,200 | Shusui |
| 1,500 | Hi Utsuri |
| 1,800 | Kujaku |
| 2,100 | Goshiki |
| 2,450 | Platinum Ogon |
| 2,800 | Butterfly Kohaku |
| 3,200 | Kin Showa |
| 3,600 | Ochiba |
| 4,000 | Kin Ryu |

## What's inside

```
.github/workflows/koi-pond.yml   Daily Action: counts contributions, redraws the pond, commits it
scripts/render.mjs               Draws the pond SVG from a contribution count (no dependencies)
scripts/build.mjs                Fetches your count from the GitHub GraphQL API and writes the SVG
assets/koi-pond.svg              The current pond, updated by the Action
LICENSE                          MIT License
```

Node 18 or newer runs it. There is no `package.json` and nothing to install.

## Use it on your profile

### 1. Make your own copy

Click **Use this template** at the top of this page, then **Create a new repository**. Name it anything, for example `living-pond`, and make it **public** so your profile can load the image.

### 2. Run the Action once

In your new repository, open **Actions**, choose **Koi pond**, and click **Run workflow**. In about a minute it commits `assets/koi-pond.svg` drawn from your own contributions. After that it runs every day at 00:17 UTC.

If the run fails while pushing, open **Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, save, and run it again.

### 3. Show it on your profile

Your profile README lives in a public repository named exactly like your username (`<you>/<you>`). Create it if you do not have one, then add:

```html
<img src="https://raw.githubusercontent.com/<you>/living-pond/main/assets/koi-pond.svg" alt="My koi pond" width="100%">
```

Replace `<you>` with your username and `living-pond` with the name you chose in step 1.

**Shortcut:** name the copy from step 1 exactly like your username. Its README then becomes your profile README. Replace the README with only the `<img src="assets/koi-pond.svg">` line if you do not want these docs on your profile.

## Options

**Count private contributions.** By default the Action uses `GITHUB_TOKEN`, which sees public contributions plus the private ones your profile already shows. To count all private work, create a fine-grained personal access token with read-only access and save it as a repository secret named `KOI_TOKEN`.

**Preview locally.**

```bash
node scripts/build.mjs --user <you> --count 1200   # draw the pond for a given count
node scripts/build.mjs --user <you> --preview      # write preview/ with every tier and a slider page
```

Open `preview/index.html` in a browser and drag the slider from 0 to 4,200.

**Change the pond.** Tiers, koi thresholds, colours and decorations live in `scripts/render.mjs`. `TIERS` and `KOI` at the top of the file set the thresholds.

**Keep it running.** GitHub pauses scheduled workflows after 60 days without activity in a repository. If your pond stops updating, re-enable the workflow from the **Actions** tab.

## License and credit

MIT License, Copyright (c) 2026 [Faisol Rukmana (@Avrohandri)](https://github.com/Avrohandri).

You may use, copy, change and share this project, including in commercial work. Keep the `LICENSE` file and the copyright line at the top of each script in every copy. A link back to this repository from your README is appreciated.

The visual style takes cues from Living Pond by Lucentride Studio. All code in this repository is original.
