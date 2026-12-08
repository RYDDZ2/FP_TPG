/**
 * renderer.js
 * 1280x720 (16:9) Pixel-Perfect Canvas Renderer.
 * Renders the 2x expanded logical world cleanly with pixel-crisp sprite drawing,
 * smooth winding Catmull-Rom Zuma paths, scenery trees/rocks, and launcher dais.
 */
window.EF = window.EF || {};

window.EF.Renderer = class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.game = game;
    this.time = 0;
    this.sceneryKey = '';
    this.sceneryProps = [];
    this.roadCobbles = [];
  }

  getScale() {
    return window.EF.CONFIG.RENDER_SCALE || 1;
  }

  sx(wx) {
    return Math.round(wx * this.getScale());
  }

  sy(wy) {
    return Math.round(wy * this.getScale());
  }

  distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  ensureScenery() {
    const key = `${this.game.currentStageId}_${this.game.currentBiome}_${this.game.pathManager.paths.length}`;
    if (this.sceneryKey === key) return;
    this.sceneryKey = key;
    this.sceneryProps = [];
    this.roadCobbles = [];

    const biome = this.game.currentBiome || 'forest';
    const candidates = [
      [56, 56], [190, 52], [350, 58], [520, 52], [700, 56], [890, 54], [1080, 58], [1210, 66],
      [68, 512], [235, 515], [410, 512], [585, 518], [760, 514], [940, 516], [1120, 514], [1215, 505],
      [88, 285], [320, 225], [510, 290], [670, 210], [875, 295], [1055, 250], [1175, 365], [275, 420]
    ];

    for (let i = 0; i < candidates.length; i++) {
      const [cx, cy] = candidates[i];
      let blocked = false;
      for (const path of this.game.pathManager.paths) {
        for (const seg of path.segments) {
          if (this.distToSegment(cx, cy, seg.x1, seg.y1, seg.x2, seg.y2) < 56) {
            blocked = true;
            break;
          }
        }
        if (blocked) break;
      }
      if (blocked) continue;

      for (const sl of this.game.troopManager.slots) {
        if (Math.hypot(cx - sl.x, cy - sl.y) < 52) {
          blocked = true;
          break;
        }
      }
      if (blocked || Math.hypot(cx - this.game.launcher.x, cy - this.game.launcher.y) < 95) continue;

      const propKey = this.game.assets.getSprite(`prop_${biome}_1`) && (i % 3 === 1)
        ? `prop_${biome}_1`
        : `prop_${biome}_0`;
      if (this.game.assets.getSprite(propKey)) {
        this.sceneryProps.push({ x: cx, y: cy, key: propKey, isTree: propKey.endsWith('_0') });
      }
    }

    // Precompute deterministic fantasy cobblestones along all paths
    for (let pIdx = 0; pIdx < this.game.pathManager.paths.length; pIdx++) {
      const path = this.game.pathManager.paths[pIdx];
      for (let d = 18; d < path.totalLength - 18; d += 18) {
        const sample = this.game.pathManager.sampleAtDistance(pIdx, d);
        const perp = sample.angle + Math.PI / 2;
        const offset = (((d * 17 + pIdx * 11) % 23) - 11);
        this.roadCobbles.push({
          x: sample.x + Math.cos(perp) * offset,
          y: sample.y + Math.sin(perp) * offset,
          w: 5 + ((d * 3) % 4),
          h: 3 + (d % 3),
          shade: d % 36 === 0 ? 1 : 0
        });
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.time += 0.016;

    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (this.game.shakeTimer > 0 && this.game.save.data.settings.screenShake) {
      const mag = this.game.shakeIntensity * this.getScale();
      ctx.translate(Math.round((Math.random() * 2 - 1) * mag), Math.round((Math.random() * 2 - 1) * mag));
    }

    this.ensureScenery();
    this.renderBackground(ctx, W, H);
    this.renderPaths(ctx);
    this.renderCorruptionZones(ctx);
    this.renderSlots(ctx);
    this.renderTroopsAndProps(ctx);
    this.renderEnemies(ctx);
    this.renderLauncher(ctx);
    this.renderProjectiles(ctx);
    this.renderEffects(ctx);

    ctx.restore();
  }

  renderBackground(ctx, W, H) {
    const biome = this.game.currentBiome || 'forest';
    // Non-repetitive 64x64 multi-variant tile grid
    for (let ty = 0; ty * 64 < H; ty++) {
      for (let tx = 0; tx * 64 < W; tx++) {
        const v = (tx * 7 + ty * 13 + (tx ^ ty)) & 3;
        const tile = this.game.assets.getSprite(`tile_${biome}_${v}`);
        if (tile) {
          ctx.drawImage(tile, tx * 64, ty * 64);
        } else {
          ctx.fillStyle = '#244729';
          ctx.fillRect(tx * 64, ty * 64, 64, 64);
        }
      }
    }

    // Crafted Stone Battlement Launcher Terrace at bottom (y >= 576 in 1280x720 world)
    const terraceY = this.sy(576);
    ctx.fillStyle = 'rgba(13, 9, 22, 0.72)';
    ctx.fillRect(0, terraceY, W, H - terraceY);
    // Stone brick trim border
    ctx.fillStyle = '#1b1429';
    ctx.fillRect(0, terraceY - 5, W, 8);
    ctx.fillStyle = '#6f5aa1';
    ctx.fillRect(0, terraceY - 5, W, 2);
    for (let bx = 0; bx < W; bx += 32) {
      ctx.fillStyle = '#4e3f73';
      ctx.fillRect(bx + 2, terraceY - 3, 28, 4);
    }
  }

  renderPaths(ctx) {
    const biome = this.game.currentBiome || 'forest';
    const S = this.getScale();
    const pathPalette = {
      forest: { grassEdge: '#2e4a27', outer: '#4a3521', inner: '#8f7150', cobble1: '#a88762', cobble2: '#75593c', dash: '#c4a67e' },
      snow: { grassEdge: '#5b829e', outer: '#2c3d52', inner: '#5a7899', cobble1: '#7c9ec2', cobble2: '#465f7a', dash: '#a8cbe8' },
      volcano: { grassEdge: '#47231e', outer: '#241a1c', inner: '#4f3d40', cobble1: '#6e575a', cobble2: '#382a2c', dash: '#9e442b' },
      storm: { grassEdge: '#2b355c', outer: '#242947', inner: '#56618f', cobble1: '#7884b8', cobble2: '#424b70', dash: '#a2b0e6' },
      void: { grassEdge: '#291542', outer: '#1a0e2b', inner: '#3f2661', cobble1: '#5d3b8a', cobble2: '#2d1947', dash: '#9b4ee0' }
    }[biome] || { grassEdge: '#2e4a27', outer: '#4a3521', inner: '#8f7150', cobble1: '#a88762', cobble2: '#75593c', dash: '#c4a67e' };

    for (const path of this.game.pathManager.paths) {
      const pts = path.waypoints;
      if (pts.length < 2) continue;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(this.sx(pts[0][0]), this.sy(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(this.sx(pts[i][0]), this.sy(pts[i][1]));

      // Soft terrain-to-road transition
      ctx.strokeStyle = pathPalette.grassEdge;
      ctx.lineWidth = Math.round(52 * S);
      ctx.stroke();

      // Road outer bevel border
      ctx.strokeStyle = pathPalette.outer;
      ctx.lineWidth = Math.round(44 * S);
      ctx.stroke();

      // Road dirt/stone surface
      ctx.strokeStyle = pathPalette.inner;
      ctx.lineWidth = Math.round(35 * S);
      ctx.stroke();
    }

    // Textured fantasy cobblestones & pebbles along the road
    for (const cb of this.roadCobbles) {
      ctx.fillStyle = cb.shade ? pathPalette.cobble1 : pathPalette.cobble2;
      ctx.fillRect(this.sx(cb.x), this.sy(cb.y), cb.w, cb.h);
    }

    // Subtle animated rune guide line
    for (const path of this.game.pathManager.paths) {
      const pts = path.waypoints;
      if (pts.length < 2) continue;
      ctx.save();
      ctx.setLineDash([7, 13]);
      ctx.lineDashOffset = -(this.time * 24);
      ctx.strokeStyle = pathPalette.dash;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.sx(pts[0][0]), this.sy(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(this.sx(pts[i][0]), this.sy(pts[i][1]));
      ctx.stroke();
      ctx.restore();

      // Ornate Spawn Portal at start
      const sx = this.sx(path.spawnPoint[0]);
      const sy = this.sy(path.spawnPoint[1]);
      const pulse = Math.sin(this.time * 4) * 3;
      ctx.fillStyle = '#140924';
      ctx.fillRect(sx - 3, sy - 22, 22, 44);
      ctx.fillStyle = '#5b3c8a';
      ctx.fillRect(sx, sy - 19, 16, 38);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(sx + 3, sy - 14 - pulse * 0.5, 10, 28 + pulse);
      ctx.fillStyle = '#f5d0fe';
      ctx.fillRect(sx + 6, sy - 7, 4, 14);
    }

    // Ornate 64x72 Pixel Castle Gatehouse at end of path
    if (this.game.pathManager.paths.length > 0) {
      const gx = this.sx(this.game.pathManager.paths[0].endPoint[0]);
      const gy = this.sy(this.game.pathManager.paths[0].endPoint[1]);
      const gateSpr = this.game.assets.getSprite(`gate_${biome}`);
      if (gateSpr) {
        ctx.drawImage(gateSpr, gx - 24, gy - 44);
      }
    }
  }

  renderCorruptionZones(ctx) {
    const S = this.getScale();
    for (const z of this.game.bossManager.corruptionZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 34, 189, 0.30)';
      ctx.beginPath();
      ctx.arc(this.sx(z.x), this.sy(z.y), z.radius * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderSlots(ctx) {
    const tm = this.game.troopManager;
    const S = this.getScale();
    const mx = this.game.input.mouseX;
    const my = this.game.input.mouseY;
    const hoveredSlot = tm.findSlotAt(mx, my, 28);

    if (tm.selectedTroop) {
      const st = tm.selectedTroop.getStats();
      ctx.save();
      ctx.fillStyle = 'rgba(255, 216, 102, 0.08)';
      ctx.strokeStyle = 'rgba(255, 216, 102, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.sx(tm.selectedTroop.x), this.sy(tm.selectedTroop.y), st.range * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (tm.pendingShopType && hoveredSlot && !hoveredSlot.troop) {
      const cfg = window.EF.CONFIG.TROOPS[tm.pendingShopType];
      ctx.save();
      ctx.fillStyle = 'rgba(98, 207, 147, 0.14)';
      ctx.strokeStyle = 'rgba(98, 207, 147, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.sx(hoveredSlot.x), this.sy(hoveredSlot.y), cfg.range * S, 0, Math.PI * 2);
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
      const px = this.sx(slot.x);
      const py = this.sy(slot.y);

      const platKey = (isHovered && tm.pendingShopType && !slot.troop) ? 'slot_hover' : 'slot_idle';
      const platSpr = this.game.assets.getSprite(platKey);
      if (platSpr) {
        ctx.drawImage(platSpr, px - 22, py - 18);
      }

      if (isMergeCandidate) {
        const blink = Math.sin(this.time * 10) > 0;
        ctx.strokeStyle = blink ? '#ffd866' : '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px - 25, py - 32, 50, 50);
      }

      if (isHovered && tm.pendingShopType && !slot.troop) {
        const spr = this.game.assets.getSprite(`troop_${tm.pendingShopType}_lv1_f0`);
        if (spr) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(spr, px - 24, py - 35);
          ctx.restore();
        }
      }
    }
  }

  renderTroopsAndProps(ctx) {
    const items = [];
    for (const prop of this.sceneryProps) {
      items.push({ kind: 'prop', y: prop.y, prop });
    }
    for (const troop of this.game.troopManager.troops) {
      items.push({ kind: 'troop', y: troop.y, troop });
    }
    items.sort((a, b) => a.y - b.y);

    const tm = this.game.troopManager;
    for (const item of items) {
      if (item.kind === 'prop') {
        const { x, y, key, isTree } = item.prop;
        const spr = this.game.assets.getSprite(key);
        if (spr) {
          const sway = isTree ? Math.round(Math.sin(this.time * 2.2 + x * 0.1) * 1) : 0;
          ctx.drawImage(spr, this.sx(x) - Math.round(spr.width / 2) + sway, this.sy(y) - Math.round(spr.height * 0.72));
        }
      } else {
        const troop = item.troop;
        const px = this.sx(troop.x);
        const py = this.sy(troop.y);
        const frame = troop.attackAnimTimer > 0 ? 1 : (Math.floor(troop.animTimer * 3) % 2);
        const key = `troop_${troop.typeId}_lv${troop.level}_f${frame}`;
        const spr = this.game.assets.getSprite(key);

        if (troop === tm.selectedTroop) {
          ctx.strokeStyle = '#ffd866';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - 24, py - 35, 48, 48);
        }

        if (spr) {
          ctx.save();
          ctx.translate(px, py - 11);
          if (troop.facing < 0) ctx.scale(-1, 1);
          ctx.drawImage(spr, -24, -24);
          ctx.restore();
        }

        // Level stars under platform
        for (let i = 0; i < troop.level; i++) {
          ctx.fillStyle = '#120d1c';
          ctx.fillRect(px - (troop.level * 6) / 2 + i * 7 - 1, py + 15, 6, 6);
          ctx.fillStyle = '#ffd866';
          ctx.fillRect(px - (troop.level * 6) / 2 + i * 7, py + 16, 4, 4);
        }

        if (troop.disruptTimer > 0) {
          ctx.fillStyle = '#ff5d73';
          ctx.fillRect(px - 2, py - 40, 4, 8);
        }
      }
    }
  }

  renderEnemies(ctx) {
    const sorted = [...this.game.enemyManager.enemies].sort((a, b) => a.y - b.y);
    const elements = window.EF.CONFIG.ELEMENTS;

    for (const e of sorted) {
      if (e.distance < 0) continue;
      const x = this.sx(e.x);
      const y = this.sy(e.y);
      const spr = e.isBoss
        ? this.game.assets.getSprite(`boss_${e.typeId}`)
        : this.game.assets.getSprite(`enemy_${e.typeId}_f${e.frozenTimer > 0 ? 0 : (Math.floor(e.animTimer * 5) % 2)}`);

      const sw = spr ? spr.width : 48;
      const sh = spr ? spr.height : 48;
      const drawX = Math.round(x - sw / 2);
      const drawY = Math.round(y - sh + 12);

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x - Math.round(sw * 0.28), y + 7, Math.round(sw * 0.56), 5);

      if (spr) {
        ctx.drawImage(spr, drawX, drawY);
      }

      if (e.hitFlashTimer > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(drawX + 6, drawY + 6, sw - 12, sh - 12);
      }

      if (e.frozenTimer > 0) {
        ctx.fillStyle = 'rgba(130, 235, 255, 0.36)';
        ctx.fillRect(drawX + 4, drawY + 4, sw - 8, sh - 8);
        ctx.strokeStyle = '#d4f8ff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(drawX + 4, drawY + 4, sw - 8, sh - 8);
      } else if (e.slowTimer > 0) {
        ctx.strokeStyle = '#7ee8fa';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(drawX + 4, drawY + 4, sw - 8, sh - 8);
      }

      if (e.voidShieldHp > 0) {
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - Math.round(sh * 0.25), Math.round(sw * 0.44), 0, Math.PI * 2);
        ctx.stroke();
      }

      // HP Bar
      const barW = e.isBoss ? (sw >= 112 ? 68 : 52) : (sw >= 64 ? 40 : 28);
      const barY = drawY - 6;
      ctx.fillStyle = '#120a17';
      ctx.fillRect(x - barW / 2 - 1, barY - 1, barW + 2, 6);
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.isBoss ? '#e879f9' : '#4ade80';
      ctx.fillRect(x - barW / 2, barY, Math.round(barW * ratio), 4);

      const badgeEl = e.statusElement || e.element;
      if (badgeEl && elements[badgeEl]) {
        ctx.fillStyle = '#0c0814';
        ctx.fillRect(x - 5, barY - 11, 10, 10);
        ctx.fillStyle = elements[badgeEl].color;
        ctx.fillRect(x - 4, barY - 10, 8, 8);
      }
    }
  }

  renderLauncher(ctx) {
    const l = this.game.launcher;
    const elCfg = window.EF.CONFIG.ELEMENTS[l.currentElement];
    const lx = this.sx(l.x);
    const ly = this.sy(l.y);
    const S = this.getScale();

    // Dotted pixel aim guide
    ctx.save();
    ctx.strokeStyle = elCfg ? elCfg.glow : '#fff';
    ctx.globalAlpha = 0.38;
    ctx.setLineDash([8, 12]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.cos(l.angle) * (260 * S), ly + Math.sin(l.angle) * (260 * S));
    ctx.stroke();
    ctx.restore();

    // Arcane Dais Ring & 5 Elemental Rune Nodes
    ctx.save();
    ctx.strokeStyle = elCfg ? elCfg.color : '#ffd866';
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(lx, ly, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const nodeCols = ['#7ee8fa', '#3b82f6', '#ff6b35', '#52d681', '#c084fc'];
    for (let i = 0; i < 5; i++) {
      const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2 + this.time * 0.5;
      const nx = Math.round(lx + Math.cos(ang) * 54);
      const ny = Math.round(ly + Math.sin(ang) * 54);
      ctx.fillStyle = '#120c1c';
      ctx.fillRect(nx - 4, ny - 4, 8, 8);
      ctx.fillStyle = nodeCols[i];
      ctx.fillRect(nx - 3, ny - 3, 6, 6);
    }

    // Ornate Stone & Gold Pedestal
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(lx - 42, ly - 32, 84, 64);
    ctx.fillStyle = '#9e6f20';
    ctx.fillRect(lx - 39, ly - 29, 78, 58);
    ctx.fillStyle = '#ffd866';
    ctx.fillRect(lx - 39, ly - 29, 78, 4);
    ctx.fillStyle = '#2d2342';
    ctx.fillRect(lx - 29, ly - 20, 58, 40);

    // Rotating Runic Cannon Barrel
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(l.angle);
    const rx = -Math.round(l.recoilOffset * S);
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(rx - 8, -14, 56, 28);
    ctx.fillStyle = '#e6b84c';
    ctx.fillRect(rx - 6, -12, 51, 24);
    ctx.fillStyle = '#4e3f73';
    ctx.fillRect(rx - 3, -8, 36, 16);
    ctx.fillStyle = '#fff5bd';
    ctx.fillRect(rx + 39, -9, 6, 18);

    if (l.muzzleFlashTimer > 0) {
      ctx.fillStyle = elCfg.glow;
      ctx.fillRect(rx + 45, -12, 16, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx + 48, -7, 11, 14);
    }
    ctx.restore();

    // Active Elemental Orb inside Launcher core
    const orbSpr = this.game.assets.getSprite(`orb_${l.currentElement}`);
    if (orbSpr) {
      ctx.drawImage(orbSpr, lx - 16, ly - 16, 32, 32);
    }
  }

  renderProjectiles(ctx) {
    const elements = window.EF.CONFIG.ELEMENTS;
    for (const p of this.game.projectiles) {
      if (!p.active) continue;
      const el = elements[p.element] || elements.neutral;

      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        ctx.fillStyle = el.glow;
        ctx.globalAlpha = ((i + 1) / (p.trail.length + 2)) * 0.58;
        ctx.fillRect(this.sx(t.x) - 2, this.sy(t.y) - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      const px = this.sx(p.x);
      const py = this.sy(p.y);

      if (p.source === 'launcher') {
        const orbSpr = this.game.assets.getSprite(`orb_${p.element}`);
        if (orbSpr) {
          ctx.drawImage(orbSpr, px - 12, py - 12);
          continue;
        }
      }

      ctx.fillStyle = '#120d1d';
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.fillStyle = el.color;
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
  }

  renderEffects(ctx) {
    const S = this.getScale();
    for (const arc of this.game.lightningArcs) {
      const x1 = this.sx(arc.x1);
      const y1 = this.sy(arc.y1);
      const x2 = this.sx(arc.x2);
      const y2 = this.sy(arc.y2);
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) / 2 + (Math.random() * 18 - 9), (y1 + y2) / 2 + (Math.random() * 18 - 9));
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    for (const r of this.game.ringEffects) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.timer / r.maxTimer);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      const rad = r.radius * S * (1 - (r.timer / r.maxTimer) * 0.5);
      ctx.beginPath();
      ctx.arc(this.sx(r.x), this.sy(r.y), rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.game.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(this.sx(pt.x), this.sy(pt.y), Math.round(pt.size * S), Math.round(pt.size * S));
    }

    ctx.textAlign = 'center';
    for (const ft of this.game.floatingTexts) {
      const fx = this.sx(ft.x);
      const fy = this.sy(ft.y);
      ctx.font = `800 ${Math.round(ft.size || 13)}px Figtree, system-ui, sans-serif`;
      ctx.globalAlpha = Math.min(1, ft.life * 2.5);
      ctx.fillStyle = '#09060f';
      ctx.fillText(ft.text, fx + 1, fy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fx, fy);
      ctx.globalAlpha = 1;
    }
  }
};
