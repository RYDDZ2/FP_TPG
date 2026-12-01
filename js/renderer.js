/**
 * renderer.js
 * Pixel-perfect 640x360 Canvas renderer for Elemental Frontier.
 */
window.EF = window.EF || {};

window.EF.Renderer = class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.game = game;
    this.time = 0;
  }

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.time += 0.016;

    ctx.imageSmoothingEnabled = false;
    ctx.save();

    // Screen Shake
    if (this.game.shakeTimer > 0 && this.game.save.data.settings.screenShake) {
      const mag = this.game.shakeIntensity;
      const sx = Math.round((Math.random() * 2 - 1) * mag);
      const sy = Math.round((Math.random() * 2 - 1) * mag);
      ctx.translate(sx, sy);
    }

    // 1. Biome Background
    this.renderBackground(ctx, W, H);

    // 2. Enemy Paths, Portals & Kingdom Gate
    this.renderPaths(ctx);

    // 3. Boss Dark Corruption Zones
    this.renderCorruptionZones(ctx);

    // 4. Placement Slots & Merge Highlights
    this.renderSlots(ctx);

    // 5. Troops
    this.renderTroops(ctx);

    // 6. Enemies & Bosses
    this.renderEnemies(ctx);

    // 7. Primal Launcher & Aim Line
    this.renderLauncher(ctx);

    // 8. Projectiles
    this.renderProjectiles(ctx);

    // 9. Effects: Lightning Arcs, Rings, Particles, Floating Text
    this.renderEffects(ctx);

    ctx.restore();
  }

  renderBackground(ctx, W, H) {
    const biome = this.game.currentBiome || 'forest';
    const tile = this.game.assets.getSprite(`tile_${biome}`);
    if (tile) {
      for (let y = 0; y < H; y += 32) {
        for (let x = 0; x < W; x += 32) {
          ctx.drawImage(tile, x, y);
        }
      }
    } else {
      ctx.fillStyle = '#1e3525';
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle bottom launcher terrace
    ctx.fillStyle = 'rgba(14, 10, 22, 0.55)';
    ctx.fillRect(0, 286, W, 74);
    ctx.fillStyle = '#4e3f73';
    ctx.fillRect(0, 285, W, 2);
  }

  renderPaths(ctx) {
    const biome = this.game.currentBiome || 'forest';
    const pathPalette = {
      forest: { outer: '#453422', inner: '#8a6f4e', dash: '#a88a64' },
      snow: { outer: '#2d3f54', inner: '#5a7899', dash: '#82a3c7' },
      volcano: { outer: '#261d1f', inner: '#4f3f42', dash: '#8c3c27' },
      storm: { outer: '#2c3252', inner: '#5f6996', dash: '#8d99cc' },
      void: { outer: '#1d1030', inner: '#3d255e', dash: '#7e30ba' }
    }[biome] || { outer: '#453422', inner: '#8a6f4e', dash: '#a88a64' };

    for (const path of this.game.pathManager.paths) {
      const pts = path.waypoints;
      if (pts.length < 2) continue;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Road border
      ctx.strokeStyle = pathPalette.outer;
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();

      // Road surface
      ctx.strokeStyle = pathPalette.inner;
      ctx.lineWidth = 22;
      ctx.stroke();

      // Center rune dashes
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -(this.time * 18);
      ctx.strokeStyle = pathPalette.dash;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Spawn Portal at start
      const [sx, sy] = path.spawnPoint;
      const pulse = Math.sin(this.time * 4) * 2;
      ctx.fillStyle = '#2d124d';
      ctx.fillRect(sx - 2, sy - 12, 12, 24);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(sx, sy - 8 - pulse * 0.5, 8, 16 + pulse);
    }

    // Kingdom Gate at end of first path
    if (this.game.pathManager.paths.length > 0) {
      const [gx, gy] = this.game.pathManager.paths[0].endPoint;
      ctx.fillStyle = '#2e2440';
      ctx.fillRect(gx - 8, gy - 18, 22, 36);
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(gx - 8, gy - 18, 22, 3);
      ctx.fillRect(gx - 8, gy + 15, 22, 3);
      ctx.fillStyle = '#5ca4ff';
      ctx.fillRect(gx - 2, gy - 10, 10, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx + 1, gy - 6, 4, 12);
    }
  }

  renderCorruptionZones(ctx) {
    for (const z of this.game.bossManager.corruptionZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 34, 189, 0.28)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderSlots(ctx) {
    const tm = this.game.troopManager;
    const mx = this.game.input.mouseX;
    const my = this.game.input.mouseY;
    const hoveredSlot = tm.findSlotAt(mx, my, 17);

    // Selected troop range circle
    if (tm.selectedTroop) {
      const st = tm.selectedTroop.getStats();
      ctx.save();
      ctx.fillStyle = 'rgba(255, 216, 102, 0.08)';
      ctx.strokeStyle = 'rgba(255, 216, 102, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(tm.selectedTroop.x, tm.selectedTroop.y, st.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Placement preview range when hovering empty slot with shop troop selected
    if (tm.pendingShopType && hoveredSlot && !hoveredSlot.troop) {
      const cfg = window.EF.CONFIG.TROOPS[tm.pendingShopType];
      ctx.save();
      ctx.fillStyle = 'rgba(98, 207, 147, 0.12)';
      ctx.strokeStyle = 'rgba(98, 207, 147, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hoveredSlot.x, hoveredSlot.y, cfg.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const mergeTargets = tm.mergeSourceTroop
      ? new Set(tm.getMergeCandidates(tm.mergeSourceTroop))
      : null;

    for (const slot of tm.slots) {
      const isHovered = hoveredSlot === slot;
      const isMergeCandidate = slot.troop && mergeTargets && mergeTargets.has(slot.troop);

      // Stone pad (sized for 32x32 pixel troops)
      ctx.fillStyle = '#1b1429';
      ctx.fillRect(slot.x - 14, slot.y - 8, 28, 18);
      ctx.fillStyle = isHovered && tm.pendingShopType && !slot.troop ? '#62cf93' : '#584c75';
      ctx.fillRect(slot.x - 13, slot.y - 7, 26, 16);
      ctx.fillStyle = '#33284a';
      ctx.fillRect(slot.x - 11, slot.y - 5, 22, 12);

      // Glowing gold border for mergeable partner
      if (isMergeCandidate) {
        const blink = Math.sin(this.time * 10) > 0;
        ctx.strokeStyle = blink ? '#ffd866' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(slot.x - 17, slot.y - 21, 34, 34);
      }

      // Ghost preview
      if (isHovered && tm.pendingShopType && !slot.troop) {
        const spr = this.game.assets.getSprite(`troop_${tm.pendingShopType}_lv1_f0`);
        if (spr) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(spr, Math.round(slot.x - 16), Math.round(slot.y - 22));
          ctx.restore();
        }
      }
    }
  }

  renderTroops(ctx) {
    const tm = this.game.troopManager;
    for (const troop of tm.troops) {
      const frame = troop.attackAnimTimer > 0 ? 1 : (Math.floor(troop.animTimer * 3) % 2);
      const key = `troop_${troop.typeId}_lv${troop.level}_f${frame}`;
      const spr = this.game.assets.getSprite(key);

      if (troop === tm.selectedTroop) {
        ctx.strokeStyle = '#ffd866';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(troop.x - 16), Math.round(troop.y - 22), 32, 32);
      }

      if (spr) {
        ctx.save();
        ctx.translate(Math.round(troop.x), Math.round(troop.y - 6));
        if (troop.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(spr, -16, -16);
        ctx.restore();
      }

      // Merge level stars under troop
      for (let i = 0; i < troop.level; i++) {
        ctx.fillStyle = '#ffd866';
        ctx.fillRect(Math.round(troop.x - (troop.level * 4) / 2 + i * 5), Math.round(troop.y + 11), 3, 3);
      }

      // Disrupted indicator
      if (troop.disruptTimer > 0) {
        ctx.fillStyle = '#ff5d73';
        ctx.fillRect(Math.round(troop.x - 1), Math.round(troop.y - 26), 2, 5);
      }
    }
  }

  renderEnemies(ctx) {
    const sorted = [...this.game.enemyManager.enemies].sort((a, b) => a.y - b.y);
    const elements = window.EF.CONFIG.ELEMENTS;

    for (const e of sorted) {
      const x = Math.round(e.x);
      const y = Math.round(e.y);
      const spr = e.isBoss
        ? this.game.assets.getSprite(`boss_${e.typeId}`)
        : this.game.assets.getSprite(`enemy_${e.typeId}_f${e.frozenTimer > 0 ? 0 : (Math.floor(e.animTimer * 5) % 2)}`);

      const sw = spr ? spr.width : 32;
      const sh = spr ? spr.height : 32;
      const drawX = Math.round(x - sw / 2);
      const drawY = Math.round(y - sh + 9);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x - Math.round(sw * 0.28), y + 5, Math.round(sw * 0.56), 4);

      if (spr) {
        ctx.drawImage(spr, drawX, drawY);
      }

      // Hit white flash overlay
      if (e.hitFlashTimer > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(drawX + 4, drawY + 4, sw - 8, sh - 8);
      }

      // Freeze crystal overlay
      if (e.frozenTimer > 0) {
        ctx.fillStyle = 'rgba(130, 235, 255, 0.38)';
        ctx.fillRect(drawX + 3, drawY + 2, sw - 6, sh - 4);
        ctx.strokeStyle = '#d4f8ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(drawX + 3, drawY + 2, sw - 6, sh - 4);
      } else if (e.slowTimer > 0) {
        ctx.strokeStyle = '#7ee8fa';
        ctx.lineWidth = 1;
        ctx.strokeRect(drawX + 3, drawY + 3, sw - 6, sh - 6);
      }

      // Void Shield aura
      if (e.voidShieldHp > 0) {
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y - Math.round(sh * 0.2), Math.round(sw * 0.45), 0, Math.PI * 2);
        ctx.stroke();
      }

      // HP Bar
      const barW = e.isBoss ? (sw >= 64 ? 42 : 34) : (sw >= 48 ? 28 : 20);
      const barY = drawY - 5;
      ctx.fillStyle = '#120a17';
      ctx.fillRect(x - barW / 2 - 1, barY - 1, barW + 2, 4);
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.isBoss ? '#e879f9' : '#4ade80';
      ctx.fillRect(x - barW / 2, barY, Math.round(barW * ratio), 2);

      // Active Elemental Status Orb Badge or Innate Element Immunity Dot
      const badgeEl = e.statusElement || e.element;
      if (badgeEl && elements[badgeEl]) {
        ctx.fillStyle = '#0c0814';
        ctx.fillRect(x - 3, barY - 8, 6, 6);
        ctx.fillStyle = elements[badgeEl].color;
        ctx.fillRect(x - 2, barY - 7, 4, 4);
      }
    }
  }

  renderLauncher(ctx) {
    const l = this.game.launcher;
    const elCfg = window.EF.CONFIG.ELEMENTS[l.currentElement];
    const lx = Math.round(l.x);
    const ly = Math.round(l.y);

    // Dotted pixel aim guide
    ctx.save();
    ctx.strokeStyle = elCfg ? elCfg.glow : '#fff';
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.cos(l.angle) * 145, ly + Math.sin(l.angle) * 145);
    ctx.stroke();
    ctx.restore();

    // Base pedestal
    ctx.fillStyle = '#1a1226';
    ctx.fillRect(lx - 18, ly - 14, 36, 28);
    ctx.fillStyle = '#8c621c';
    ctx.fillRect(lx - 16, ly - 12, 32, 24);
    ctx.fillStyle = '#33284a';
    ctx.fillRect(lx - 13, ly - 9, 26, 18);

    // Rotating cannon barrel
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(l.angle);
    const rx = -Math.round(l.recoilOffset);
    ctx.fillStyle = '#16111f';
    ctx.fillRect(rx - 4, -7, 24, 14);
    ctx.fillStyle = '#ffd866';
    ctx.fillRect(rx - 2, -5, 20, 10);
    ctx.fillStyle = '#4e3f73';
    ctx.fillRect(rx, -3, 14, 6);

    // Muzzle flash
    if (l.muzzleFlashTimer > 0) {
      ctx.fillStyle = elCfg.glow;
      ctx.fillRect(rx + 18, -5, 7, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx + 19, -3, 4, 6);
    }
    ctx.restore();

    // Active Orb sitting in the Primal Launcher core (16x16)
    const orbSpr = this.game.assets.getSprite(`orb_${l.currentElement}`);
    if (orbSpr) {
      ctx.drawImage(orbSpr, lx - 8, ly - 8);
    }
  }

  renderProjectiles(ctx) {
    const elements = window.EF.CONFIG.ELEMENTS;
    for (const p of this.game.projectiles) {
      if (!p.active) continue;
      const el = elements[p.element] || elements.neutral;

      // Pixel trail
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        ctx.fillStyle = el.glow;
        ctx.globalAlpha = (i + 1) / (p.trail.length + 2) * 0.55;
        ctx.fillRect(Math.round(t.x - 1), Math.round(t.y - 1), 3, 3);
      }
      ctx.globalAlpha = 1;

      if (p.source === 'launcher') {
        const orbSpr = this.game.assets.getSprite(`orb_${p.element}`);
        if (orbSpr) {
          ctx.drawImage(orbSpr, Math.round(p.x - 8), Math.round(p.y - 8));
          continue;
        }
      }

      // Troop projectile pixel shape
      ctx.fillStyle = '#120d1d';
      ctx.fillRect(Math.round(p.x - 3), Math.round(p.y - 3), 6, 6);
      ctx.fillStyle = el.color;
      ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 2), 4, 4);
    }
  }

  renderEffects(ctx) {
    // Lightning arcs
    for (const arc of this.game.lightningArcs) {
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      const mx = (arc.x1 + arc.x2) / 2 + (Math.random() * 14 - 7);
      const my = (arc.y1 + arc.y2) / 2 + (Math.random() * 14 - 7);
      ctx.lineTo(mx, my);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
    }

    // Expanding AoE rings
    for (const r of this.game.ringEffects) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.timer / r.maxTimer);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      const rad = r.radius * (1 - (r.timer / r.maxTimer) * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pixel particles
    for (const pt of this.game.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // Floating combat text
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    for (const ft of this.game.floatingTexts) {
      ctx.fillStyle = '#09060f';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
  }
};
