# Elemental Frontier — Assets Directory

`AssetManager` (`js/assetManager.js`) generates crisp 16-bit procedural pixel-art sprites, portraits, elemental orbs, and biome tilesets at runtime so the game works immediately offline or over `file://` without missing textures.

To override any procedural sprite with an external PNG spritesheet, place PNG files in the matching subfolder and call `assets.tryLoadExternal(key, path)`:

- `/assets/sprites/troops/` — Troop sprites (`troop_<id>_lv<1-4>_f<0-1>`)
- `/assets/sprites/enemies/` — Enemy sprites (`enemy_<id>_f<0-1>`)
- `/assets/sprites/bosses/` — Boss sprites (`boss_<id>`)
- `/assets/sprites/projectiles/` — Elemental orb sprites (`orb_<element>`)
- `/assets/sprites/environment/` — Biome tiles (`tile_<biome>`)
- `/assets/sprites/effects/` — Particle/reaction spritesheets
- `/assets/ui/` — Custom pixel frames & portraits (`portrait_<id>`)
- `/assets/audio/` — Custom audio (opsional, otomatis dipakai bila ada): `bgm-menu.mp3`, `bgm-battle.mp3`, `bgm-boss.mp3`, dan `sfx-<nama>.mp3` (nama: shoot, hit, crit, gold, place, merge, upgrade, wave, boss, victory, defeat, freeze, melt, swirl, overload, click, dst). Jika file tidak ada, dipakai synth chiptune bawaan.
