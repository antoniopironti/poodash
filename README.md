# 💩 Poo Dash!

TEST

![CI](https://github.com/antoniopironti/poodash/actions/workflows/ci.yml/badge.svg)

A silly two-player browser racing game for 4-year-olds.

I built this as a fun side project for my kids, and as an excuse to experiment with my Claude dev workflow in a domain wildly outside my comfort zone.

Two characters race side by side while suspiciously wiggly poo obstacles scroll toward them. Each player has exactly one move: jump. First to the finish wins.

Miss a jump? Squish.
Take the lead? Crown!
Both squish at the same time? Maximum laughter.

> If both players miss the same obstacle and burst out laughing — Poo Dash! is working.

---

## Download & Play

1. Go to the [latest release](../../releases/latest)
2. Download `poodash.html`
3. Double-click to open in your browser
4. Play!

No install, no internet, no build tools needed.

---

## Gameplay

- Two players share one keyboard — **Left Shift** (P1) and **Right Shift** (P2)
- The screen splits in half; each player races in their own lane
- Both lanes get the identical obstacle pattern — the race is decided by reaction, not luck
- Miss a poo → dramatic pancake squish + speed penalty → elastic recovery
- A soft speed cap prevents runaway leads; the race always feels close
- First to the finish triggers confetti, a victory banner, and a crown

---

## Running the Game

The game ships as a single self-contained HTML file — no server, no install, no internet required at runtime.

**Build:**
```bash
npm install
npm run build
# → dist/poodash.html
```

Open `dist/poodash.html` directly in any modern browser. Click **Play** to go fullscreen and start.

**Dev server** (for development, with hot reload):
```bash
npm run dev
# → http://localhost:5173
```

---

## Stack

| Layer | Choice |
|---|---|
| Game framework | [Phaser 3](https://phaser.io/) |
| Language | TypeScript |
| Bundler | [Vite](https://vitejs.dev/) + [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) |
| Output | Single self-contained `.html` file |
| Physics | Phaser Arcade Physics |
| Audio | Phaser Sound Manager (`.ogg`) |

All assets are imported as ES modules and base64-encoded by Vite at build time. The game loads everything from data URIs — zero network requests at runtime.

---

## Controls

| Action | Player 1 | Player 2 |
|---|---|---|
| Jump | Left Shift | Right Shift |
| Mute / Unmute | M | — |

Key bindings can be changed from the Controls screen in the main menu and persist across sessions via `localStorage`.

---

## Credits

**Sprites** — [Kenney](https://kenney.nl/) (CC0 / Public Domain)
- Characters: [Platformer Characters](https://kenney.nl/assets/platformer-characters)
- Ground & backgrounds: [New Platformer Pack](https://kenney.nl/assets/new-platformer-pack)
- Poo obstacle: drawn in code with Phaser `Graphics`

**Audio** — [Kenney](https://kenney.nl/) (CC0 / Public Domain)
- Sound effects: [Impact Sounds](https://kenney.nl/assets/impact-sounds), [Interface Sounds](https://kenney.nl/assets/interface-sounds)
- Victory jingle: [Music Jingles](https://kenney.nl/assets/music-jingles)

Everything from Kenney is released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) — no attribution required, but they deserve it.

---

## License

[MIT](LICENSE)
