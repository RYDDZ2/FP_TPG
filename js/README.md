# Elemental Frontier
**2D Fantasy Pixel Art | Hybrid Tower Defense × Zuma × Fantasy RPG**

Defend the realm of **Aetheria** from Malekith and his Void Essence legions by combining **Tower Defense** troop placement and merging, **Zuma-style** Primal Launcher aiming and chain crowd-control, and **five-element Elemental Reactions**.

---

## How to Run

### Option 1 — Open Directly in Browser
Double-click `index.html` (or open it in Chrome, Edge, or Firefox). All scripts and procedural 16-bit pixel-art / chiptune assets run directly with zero build steps or external dependencies.

### Option 2 — Local Web Server
```bash
npx serve .
# or
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

---

## Controls

| Action | Input |
|---|---|
| Aim & Fire Primal Launcher | **Mouse Move + Left Click** (hold to auto-fire) |
| Select Element | **Keys `1`–`6`** (`1` Neutral, `2` Ice, `3` Water, `4` Fire, `5` Wind, `6` Lightning) or click Element bar |
| Swap Current & Next Queued Orb | **Right-Click** on open battlefield or **`Q`** |
| Deploy Troop | Click Troop in Shop → Click empty stone slot |
| Inspect / Merge / Sell Troop | Click placed Troop on battlefield |
| Primal Nova Ultimate Skill | **`F`** or click **NOVA [F]** |
| Toggle 1× / 2× Speed | **`Space`** or **`Tab`** |
| Pause / Cancel Placement | **`Esc`** |

---

## Core Mechanics

1. **Primal Launcher (Zuma Mechanic)**
   - Enemies march in ordered chains along arc-length parameterized paths (including dual and triple spawn lanes in later stages).
   - Fire elemental orbs directly into incoming chains. Use the **Current / Next** orb queue or `1`–`6` keys to set up combos.
   - Upgrade **Damage, Fire Rate, Projectile Speed, Elemental Mastery, Multi Shot, and Critical Chance** in the **Forge**.

2. **Elemental System & Reactions**
   - **Freeze (`Ice + Water`)**: Freezes target solid and blocks trailing enemies in the Zuma chain behind it.
   - **Melt (`Ice + Fire`)**: Massive single-target thermal burst damage.
   - **Swirl (`Wind + Element`)**: Spreads attached element to nearby enemies, chaining follow-up reactions.
   - **Overload (`Fire + Lightning`)**: Heavy AoE blast with knockback along the path.
   - **Electro-Charged (`Water + Lightning`)**: Periodic shock DoT + lightning arcs across nearby enemies.
   - **Elemental Immunity**: Elemental enemies (`Ice`, `Water`, `Fire`, `Wind`, `Lightning`) are immune to damage from their own element, but vulnerable to Neutral and opposing reactions.

3. **Tower Defense & Troop Merging**
   - 6 unique Troops: **Archer, Fire Mage, Ice Mage, Cannon Knight, Wind Ranger, Thunder Mage**.
   - Merge any two identical troops of the same level (`Lv.1 + Lv.1 → Lv.2`, up to `Lv.4`) to evolve their name, stats, sprite crown/aura, and unlock new tier abilities.

4. **Story, Bartle Progression & Game Modes**
   - **Prologue & Visual Novel Dialogues**: Pixel-art portraits and story briefings before stages and boss encounters, plus an interactive **Guided Tutorial** on Stage 1-1.
   - **Campaign Mode**: 5 Chapters (15 stages + Secret Chapter `Astral Sanctum`) culminating in the multi-phase boss fight against **Malekith, The Void Sovereign**.
   - **Endless Mode**: Infinite scaling waves with persistent high-wave & high-score tracking.
   - **Challenge Mode**: 5 Killer Trials (Perfect Bastion, Lone Commander, Blitzkrieg Time Attack, Void Gauntlet, Sovereign Boss Rush).
   - **Encyclopedia, Achievements & Share Reports**: Integrated across Achiever, Explorer, Socializer, and Killer player motivations, persisted in `localStorage`.

---

## Project Structure

- `index.html` — Main HTML layout, HUD, menus, and modals
- `css/` — `style.css`, `menu.css`, `game-ui.css`
- `js/` — Modular Vanilla ES6+ systems:
  - `gameConfig.js` — Centralized balancing, chapters, stages, troops, enemies, dialogue, achievements
  - `assetManager.js` — 16-bit procedural pixel-art sprite, portrait, tile, and orb generator
  - `audioManager.js` — Web Audio 16-bit chiptune SFX & BGM synthesizer
  - `saveManager.js` — `localStorage` persistence
  - `pathManager.js` — Arc-length parameterized single/multi-lane path system
  - `elementalSystem.js` & `reactionManager.js` — Elemental statuses, immunities, and 5 reactions
  - `launcher.js` & `projectile.js` — Primal Launcher, Zuma queue, upgrades, and projectile pool
  - `enemy.js`, `enemyManager.js`, `bossManager.js` — Zuma chain movement, enemy abilities, and multi-phase bosses
  - `troop.js`, `troopManager.js` — Auto-targeting defenders, slot management, and Lv.1–4 merging
  - `waveManager.js`, `stageManager.js`, `economyManager.js`, `upgradeManager.js`
  - `storyManager.js`, `achievementManager.js`, `uiManager.js`, `renderer.js`, `inputManager.js`, `gameLoop.js`, `game.js`, `main.js`
- `assets/` — Organized external asset folders (`/sprites/...`, `/ui/`, `/audio/`)

---

## Catatan redesign UI (2 Des 2026)

**Tema UI baru** (css/style.css, css/menu.css, css/game-ui.css): kaca gelap biru-malam, tombol/panel membulat,
dengan warna lima elemen (es, air, angin, api, petir) sebagai identitas. Pita lima warna dipakai di judul menu dan tepi atas modal.
Nama class CSS dan id elemen tidak diubah, jadi logika JS tetap sama.

- **Font** dibundel lokal di `assets/fonts/` (Bricolage Grotesque + Figtree, lisensi OFL). Tidak lagi memakai Google Fonts, jadi jalan offline dan aman untuk upload ke gameedukasi.com.
- **Menu utama** dua kolom (judul besar rata kiri + daftar tombol). Semua label diubah ke sentence case.
- **Dock bawah** responsif: di layar <=1120px jadi grid dua baris, di HP jadi satu kolom. Canvas tidak lagi menyusut.
- Sprite pixel-art di dalam canvas sengaja tidak diubah (itu aset dunia game). Untuk menggantinya, lihat `js/assetManager.js`.

**Perbaikan bug**
- Dialog prolog dari menu: teks tidak muncul karena game loop belum jalan saat prolog. Ditambah ticker kecil di `js/storyManager.js` (`ensureTicker`).
- Toast dibatasi maksimal 3 sekaligus dan dipindah ke bawah HUD supaya tidak menutupi nama stage.

**Cara uji cepat**: jalankan `python3 -m http.server 8000` di folder ini lalu buka http://localhost:8000
(jangan buka lewat file:// karena font dan aset dimuat lewat fetch/URL relatif).

## World map (peta dunia gaya Line Ranger)

File: `js/worldMap.js` (class `window.EF.WorldMap`, dipakai oleh `uiManager.renderChapterScreen()`).

- Node stage dibuat otomatis dari `CONFIG.CHAPTERS`; tiap chapter = satu region di peta. Tambah chapter/stage baru di config, peta ikut bertambah.
- Posisi node: `nodeSlots` (zig-zag, genap/ganjil). Chapter rahasia memakai satu node di tengah.
- Dekorasi region (hutan, salju, gunung api, badai, void) dibuat per biome dengan RNG ber-seed, jadi selalu sama.
- Status node: locked / open / cleared / current (penanda emas) / selected. Boss berbentuk duri. Bintang 0-3 per stage.
- Kontrol: drag atau scroll untuk menggeser, chip chapter untuk lompat, tombol panah kiri/kanan, klik = pilih, klik dua kali atau tombol Deploy = main, Enter/Space di node = pilih.
- Tes: dijalankan di Chromium headless (1366x768, 1024x640, 390x844), belum di perangkat sentuh asli.

## Balance & combo (3 Des 2026)

- Kurva kesulitan campaign ada di `CONFIG.DIFFICULTY` (`js/gameConfig.js`): HP per stage, HP per wave, kecepatan per stage, faktor gold awal. Ubah angkanya untuk menyetel balance tanpa menyentuh kode lain.
- Combo: reaksi elemen beruntun dalam 2,5 detik memberi bonus skor (maks. x6) dan teks "COMBO xN". Combo terbaik tampil di layar kemenangan.
- Catatan: bot tes bermain nyaris sempurna, jadi pemain manusia akan merasakan game ini lebih sulit. Setel angka di atas setelah playtest dengan teman.
