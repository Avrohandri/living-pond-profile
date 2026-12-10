<h1 align="center">Living Pond Profile</h1>

<p align="center">An animated koi pond for your GitHub profile. The more you contribute, the more it grows.</p>

<p align="center">
  <img src="assets/koi-pond.svg" alt="Animated koi pond drawn as a grid of glyphs" width="100%">
</p>

## How it grows

More contributions bring more koi, bigger koi and new things in the pond. It updates itself once a day.

<table>
  <tr>
    <td width="50%"><img src="docs/tier-300.jpg" alt="Pond at 300 contributions"><br><sub><b>300</b> · Lotus Bloom</sub></td>
    <td width="50%"><img src="docs/tier-1000.jpg" alt="Pond at 1,000 contributions"><br><sub><b>1,000</b> · Willow Shade</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/tier-2200.jpg" alt="Pond at 2,200 contributions"><br><sub><b>2,200</b> · Red Bridge</sub></td>
    <td width="50%"><img src="docs/tier-4000.jpg" alt="Pond at 4,000 contributions"><br><sub><b>4,000</b> · Legendary Pond</sub></td>
  </tr>
</table>

<sub>10 tiers, from Still Water at 0 to Legendary Pond at 4,000. 16 koi, from the first Kohaku to the golden Kin Ryu.</sub>

## Get your own

1. Click **Use this template** → **Create a new repository**. Make it **public**.
2. Open **Actions** → **Koi pond** → **Run workflow**. Your pond appears in about a minute.
3. Add it to your profile README:

```html
<img src="https://raw.githubusercontent.com/YOUR_NAME/YOUR_REPO/main/assets/koi-pond.svg" width="100%">
```

<details>
<summary>Trouble or extras</summary>

- **Push fails:** Settings → Actions → General → Workflow permissions → **Read and write**.
- **Count private work:** add a read-only fine-grained token as the secret `KOI_TOKEN`.
- **Try other numbers locally:** `node scripts/build.mjs --preview` writes `preview/index.html` with a slider.
- **Pond stopped updating:** GitHub pauses daily runs after 60 quiet days. Turn it back on in Actions.

</details>

## License

MIT © 2026 [Faisol Rukmana (@Avrohandri)](https://github.com/Avrohandri). Free to use and change. Keep the license and credit in your copy.

<sub>Visual style inspired by Living Pond by Lucentride Studio. All code here is original.</sub>
