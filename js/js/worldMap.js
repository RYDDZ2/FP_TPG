/**
 * worldMap.js
 * World map bergaya Line Ranger untuk Campaign.
 *
 * Satu peta lebar yang bisa digeser (drag / scroll / tombol panah). Tiap chapter adalah
 * satu region bertema biome, berisi stage-stage sebagai node yang tersambung jalur.
 *  - Node terkunci: abu-abu + gembok
 *  - Node terbuka yang belum selesai: berdenyut + penanda "kamu di sini"
 *  - Node selesai: warna biome + bintang
 *  - Node boss: lebih besar dengan lingkaran duri
 * Klik node untuk melihat detail di bar bawah, lalu tekan Deploy.
 *
 * Untuk menambah chapter/stage: cukup ubah CONFIG.CHAPTERS di gameConfig.js,
 * peta ikut menyesuaikan (posisi node di-layout otomatis lewat tabel NODE_SLOTS).
 */
window.EF = window.EF || {};

window.EF.WorldMap = class WorldMap {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;

    // ---- ukuran dunia (koordinat SVG) ----
    this.VB_H = 560;
    this.X0 = 60;            // margin kiri
    this.REGION_W = 620;     // lebar satu region chapter
    this.SECRET_W = 440;     // lebar region rahasia
    this.nodeSlots = [
      // posisi node dalam region: genap naik-turun satu pola, ganjil kebalikannya (jalur berkelok)
      [[150, 410], [340, 260], [530, 390]],
      [[150, 190], [340, 330], [530, 200]]
    ];

    this.biomeColor = {
      forest: '#52d681', snow: '#7ee8fa', volcano: '#ff6b35', storm: '#ffd84a', void: '#9a7bff'
    };
    this.biomeGround = {
      forest: '#2d7a4f', snow: '#6fa3c7', volcano: '#7a3b2c', storm: '#3f4a85', void: '#3b2a72', secret: '#1b1638'
    };

    this.scroll = document.getElementById('world-scroll');
    this.canvas = document.getElementById('world-canvas');
    this.nav = document.getElementById('world-chapter-nav');
    this.bar = document.getElementById('world-stage-bar');
    this.btnPrev = document.getElementById('world-prev');
    this.btnNext = document.getElementById('world-next');

    this.selectedStageId = null;
    this.regions = [];
    this.nodes = [];
    this.totalW = 0;
    this._suppressClick = false;
    this._bindEvents();
  }

  /* ====================== LAYOUT ====================== */

  _layout() {
    const chapters = window.EF.CONFIG.CHAPTERS;
    this.regions = [];
    this.nodes = [];
    let x = this.X0;
    chapters.forEach((ch, i) => {
      const w = ch.isSecret ? this.SECRET_W : this.REGION_W;
      const region = { index: i, chapter: ch, x0: x, w, biome: ch.isSecret ? 'secret' : ch.biome };
      this.regions.push(region);
      const slots = this.nodeSlots[i % 2];
      ch.stages.forEach((st, j) => {
        const slot = ch.isSecret ? [230, 300] : (slots[j] || slots[slots.length - 1]);
        this.nodes.push({
          stage: st, chapter: ch, region, indexInChapter: j,
          x: x + slot[0], y: slot[1],
          isBoss: /boss/i.test(st.name)
        });
      });
      x += w;
    });
    this.totalW = x + this.X0;
  }

  _rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Jalur mulus (Catmull-Rom → cubic Bezier) melewati semua node. */
  _segments() {
    const P = this.nodes.map((n) => [n.x, n.y]);
    const segs = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      segs.push({ p1, c1, c2, p2 });
    }
    return segs;
  }

  _cubic(s, t) {
    const u = 1 - t;
    return [
      u * u * u * s.p1[0] + 3 * u * u * t * s.c1[0] + 3 * u * t * t * s.c2[0] + t * t * t * s.p2[0],
      u * u * u * s.p1[1] + 3 * u * u * t * s.c1[1] + 3 * u * t * t * s.c2[1] + t * t * t * s.p2[1]
    ];
  }

  /* ====================== SCENERY ====================== */

  _scenery(region, trailPts) {
    const rnd = this._rng(1000 + region.index * 77);
    const out = [];
    const x0 = region.x0 - 10, x1 = region.x0 + region.w - 10;
    const bannerBox = { x: region.x0, y: 0, w: 360, h: 112 };
    const nodePts = this.nodes.filter((n) => n.region === region);

    const free = (x, y, pad) => {
      if (x > bannerBox.x && x < bannerBox.x + bannerBox.w && y < bannerBox.h) return false;
      for (const n of nodePts) if ((n.x - x) ** 2 + (n.y - y) ** 2 < (pad + 60) ** 2) return false;
      for (const p of trailPts) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < (pad + 22) ** 2) return false;
      return true;
    };
    const scatter = (count, pad, make) => {
      let placed = 0, tries = 0;
      while (placed < count && tries < count * 10) {
        tries++;
        const x = x0 + rnd() * (x1 - x0), y = 70 + rnd() * 470;
        if (!free(x, y, pad)) continue;
        out.push(make(x, y, rnd));
        placed++;
      }
    };

    const tree = (x, y, s, c1, c2, trunk) =>
      `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})"><rect x="-3" y="0" width="6" height="14" fill="${trunk}"/><polygon points="0,-34 19,2 -19,2" fill="${c1}"/><polygon points="0,-50 14,-16 -14,-16" fill="${c2}"/></g>`;

    switch (region.biome) {
      case 'forest':
        scatter(26, 20, (x, y, r) => tree(x, y, 0.8 + r() * 0.7, '#1f6b42', '#2f8f56', '#5b3d26'));
        scatter(14, 14, (x, y, r) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(7 + r() * 9).toFixed(0)}" fill="#3fae68" opacity=".85"/>`);
        scatter(30, 6, (x, y, r) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3" fill="${['#fde68a', '#fbcfe8', '#ffffff'][(r() * 3) | 0]}" opacity=".8"/>`);
        break;
      case 'snow':
        scatter(24, 20, (x, y, r) => tree(x, y, 0.8 + r() * 0.7, '#2f6f86', '#eaf8ff', '#4b5a6b'));
        scatter(9, 16, (x, y, r) => { const s = 10 + r() * 14; return `<polygon points="${x.toFixed(0)},${(y - s * 1.6).toFixed(0)} ${(x + s).toFixed(0)},${y.toFixed(0)} ${x.toFixed(0)},${(y + s * 0.8).toFixed(0)} ${(x - s).toFixed(0)},${y.toFixed(0)}" fill="#9fe7ff" opacity=".75"/>`; });
        scatter(40, 4, (x, y) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.2" fill="#ffffff" opacity=".7"/>`);
        break;
      case 'volcano':
        out.push(`<g transform="translate(${region.x0 + region.w - 150},${520})"><polygon points="-120,0 -30,-170 30,-170 120,0" fill="#2d1a1a"/><polygon points="-30,-170 30,-170 18,-150 -18,-150" fill="#ff6b35"/></g>`);
        scatter(18, 18, (x, y, r) => { const s = 12 + r() * 18; return `<polygon points="${(x - s).toFixed(0)},${y.toFixed(0)} ${(x - s * 0.4).toFixed(0)},${(y - s).toFixed(0)} ${(x + s * 0.5).toFixed(0)},${(y - s * 0.8).toFixed(0)} ${(x + s).toFixed(0)},${y.toFixed(0)}" fill="#3b2323"/>`; });
        scatter(9, 24, (x, y, r) => `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(18 + r() * 22).toFixed(0)}" ry="${(8 + r() * 8).toFixed(0)}" fill="#ff6b35" opacity=".85"/>`);
        scatter(26, 4, (x, y) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2" fill="#ffb27a" opacity=".8"/>`);
        break;
      case 'storm':
        scatter(11, 40, (x, y, r) => { const s = 0.8 + r() * 0.9; return `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})" fill="#6a74b0" opacity=".85"><circle cx="-26" cy="4" r="18"/><circle cx="0" cy="-6" r="24"/><circle cx="28" cy="4" r="18"/><rect x="-44" y="4" width="90" height="18" rx="9"/></g>`; });
        scatter(9, 18, (x, y, r) => { const s = 0.7 + r() * 0.8; return `<polygon transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})" points="6,-26 -10,2 -1,2 -8,28 14,-6 3,-6" fill="#ffd84a" opacity=".9"/>`; });
        scatter(26, 4, (x, y) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2" fill="#c9d3ff" opacity=".7"/>`);
        break;
      case 'void':
        scatter(14, 20, (x, y, r) => { const s = 10 + r() * 16; return `<polygon points="${x.toFixed(0)},${(y - s * 2.4).toFixed(0)} ${(x + s * 0.7).toFixed(0)},${(y - s * 0.4).toFixed(0)} ${(x + s * 0.5).toFixed(0)},${y.toFixed(0)} ${(x - s * 0.5).toFixed(0)},${y.toFixed(0)} ${(x - s * 0.7).toFixed(0)},${(y - s * 0.4).toFixed(0)}" fill="${r() < 0.5 ? '#8a6bf2' : '#5b3fc4'}"/>`; });
        scatter(12, 14, (x, y, r) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(4 + r() * 7).toFixed(0)}" fill="#c9a8ff" opacity=".55"/>`);
        scatter(6, 40, (x, y) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="30" fill="none" stroke="#9a7bff" stroke-width="2" stroke-dasharray="4 8" opacity=".5"/>`);
        break;
      default: // secret
        scatter(46, 4, (x, y, r) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.4 + r() * 2.2).toFixed(1)}" fill="#ffffff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`);
        out.push(`<circle cx="${nodePts[0].x}" cy="${nodePts[0].y}" r="120" fill="none" stroke="#9a7bff" stroke-width="2" stroke-dasharray="3 12" opacity=".6"/>`);
    }
    return out.join('');
  }

  /* ====================== RENDER ====================== */

  _star(cx, cy, R, r) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r : R;
      p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
    }
    return p.join(' ');
  }

  _cleanName(name) {
    return name.replace(/\s*\((final )?boss\)\s*$/i, '');
  }

  /** Stage "sekarang": stage terbuka pertama yang belum punya bintang. */
  getCurrentNode() {
    const save = this.game.save;
    const main = this.nodes.filter((n) => !n.chapter.isSecret);
    return main.find((n) => save.isStageUnlocked(n.stage.id) && !(save.data.stageStars[n.stage.id] > 0))
      || main[main.length - 1];
  }

  render() {
    if (!this.scroll) return;
    const save = this.game.save;
    this._layout();
    const H = this.VB_H;

    // ---- jalur ----
    const segs = this._segments();
    const trailPts = [];
    segs.forEach((s) => { for (let t = 0; t <= 1; t += 0.05) trailPts.push(this._cubic(s, t)); });
    const d = (s) => `M${s.p1[0].toFixed(1)},${s.p1[1].toFixed(1)} C${s.c1[0].toFixed(1)},${s.c1[1].toFixed(1)} ${s.c2[0].toFixed(1)},${s.c2[1].toFixed(1)} ${s.p2[0].toFixed(1)},${s.p2[1].toFixed(1)}`;

    // ---- latar ----
    const stops = this.regions.map((r) => `<stop offset="${((r.x0 + r.w / 2) / this.totalW).toFixed(3)}" stop-color="${this.biomeGround[r.biome]}"/>`).join('');
    let svg = `<svg id="world-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.totalW} ${H}" role="group" aria-label="World map of Aetheria">
      <defs>
        <linearGradient id="wm-ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${this.totalW}" y2="0">${stops}</linearGradient>
        <linearGradient id="wm-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#050814" stop-opacity=".5"/><stop offset=".25" stop-color="#050814" stop-opacity="0"/>
          <stop offset=".75" stop-color="#050814" stop-opacity="0"/><stop offset="1" stop-color="#050814" stop-opacity=".55"/>
        </linearGradient>
      </defs>
      <rect width="${this.totalW}" height="${H}" fill="url(#wm-ground)"/>`;

    this.regions.forEach((r) => { svg += this._scenery(r, trailPts); });
    svg += `<rect width="${this.totalW}" height="${H}" fill="url(#wm-shade)"/>`;

    // ---- jalur dasar + bagian yang sudah ditempuh ----
    segs.forEach((s) => { svg += `<path d="${d(s)}" fill="none" stroke="rgba(8,10,26,.38)" stroke-width="16" stroke-linecap="round"/>`; });
    segs.forEach((s, i) => {
      const toNode = this.nodes[i + 1];
      const traveled = save.isStageUnlocked(toNode.stage.id) && !(toNode.chapter.isSecret && !save.isStageUnlocked('S-1'));
      svg += traveled
        ? `<path d="${d(s)}" fill="none" stroke="#ffc94d" stroke-width="7" stroke-linecap="round"/>`
        : `<path d="${d(s)}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/>`;
    });

    // ---- banner region ----
    this.regions.forEach((r) => {
      const ch = r.chapter;
      const any = ch.stages.some((st) => save.isStageUnlocked(st.id));
      const stars = ch.stages.reduce((a, st) => a + (save.data.stageStars[st.id] || 0), 0);
      const kicker = ch.isSecret ? 'Secret chapter' : `Chapter ${ch.id}`;
      const title = ch.title.replace(/^(Secret )?Chapter( \d+)?:\s*/, '');
      svg += `<g transform="translate(${r.x0 + 20},26)" class="wm-banner${any ? '' : ' dim'}">
        <rect width="${ch.isSecret ? 250 : 330}" height="62" rx="16" fill="rgba(8,12,30,.82)" stroke="rgba(150,170,255,.3)"/>
        <text x="18" y="24" class="wm-b-kicker">${kicker}</text>
        <text x="18" y="48" class="wm-b-title">${title}</text>
        <text x="${(ch.isSecret ? 250 : 330) - 16}" y="24" text-anchor="end" class="wm-b-stars">${any ? `★ ${stars}/${ch.stages.length * 3}` : 'Locked'}</text>
      </g>`;
    });

    // ---- node ----
    const cur = this.getCurrentNode();
    if (!this.selectedStageId || !this.nodes.some((n) => n.stage.id === this.selectedStageId)) {
      this.selectedStageId = cur.stage.id;
    }
    this.nodes.forEach((n) => {
      const id = n.stage.id;
      const unlocked = save.isStageUnlocked(id);
      const stars = save.data.stageStars[id] || 0;
      const isCur = cur && cur.stage.id === id && unlocked;
      const biome = n.chapter.isSecret ? 'void' : n.chapter.biome;
      const col = this.biomeColor[biome];
      const r = n.isBoss ? 40 : 32;
      const state = !unlocked ? 'locked' : (stars > 0 ? 'cleared' : 'open');
      const face = !unlocked ? '#2a3358' : col;
      const label = `Stage ${id}: ${this._cleanName(n.stage.name)}${unlocked ? `, ${stars} of 3 stars` : ', locked'}`;

      let g = `<g class="wm-node ${state}${isCur ? ' current' : ''}${this.selectedStageId === id ? ' selected' : ''}" data-stage="${id}" tabindex="0" role="button" aria-label="${label}" transform="translate(${n.x},${n.y})">`;
      if (isCur) g += `<circle class="wm-pulse" r="${r + 4}" fill="none" stroke="${col}" stroke-width="4"/>`;
      if (n.isBoss) {
        const pts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12, rr = i % 2 ? r + 3 : r + 13;
          pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
        }
        g += `<polygon points="${pts.join(' ')}" fill="${unlocked ? '#ff5d7d' : '#4a3a63'}" opacity="${unlocked ? 0.95 : 0.8}"/>`;
      }
      g += `<circle class="wm-sel" r="${r + (n.isBoss ? 20 : 9)}" fill="none" stroke="#ffffff" stroke-width="3"/>`;
      g += `<g class="wm-face"><circle r="${r}" fill="${face}" stroke="${unlocked ? '#0b1022' : '#475180'}" stroke-width="4"/>
        <circle r="${r - 5}" fill="none" stroke="${unlocked ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.12)'}" stroke-width="2"/>`;
      if (unlocked) {
        g += `<text class="wm-num" y="1">${id}</text>`;
      } else {
        g += `<g fill="#8f9bc7"><rect x="-10" y="-2" width="20" height="15" rx="3"/><path d="M-6 -2 v-5 a6 6 0 0 1 12 0 v5" fill="none" stroke="#8f9bc7" stroke-width="3.5"/></g>`;
      }
      g += `</g>`;
      // bintang
      const sy = r + (n.isBoss ? 24 : 17);
      [-18, 0, 18].forEach((dx, k) => {
        const filled = k < stars;
        g += `<polygon points="${this._star(dx, sy + (k === 1 ? -3 : 0), 8, 3.4)}" fill="${filled ? '#ffc94d' : 'rgba(255,255,255,.22)'}" stroke="rgba(8,12,30,.6)" stroke-width="1"/>`;
      });
      g += `<text class="wm-name" y="${sy + 28}">${this._cleanName(n.stage.name)}</text>`;
      g += `</g>`;
      svg += g;

      // penanda posisi komandan
      if (isCur) {
        svg += `<g transform="translate(${n.x},${n.y - r - (n.isBoss ? 18 : 8)})"><g class="wm-marker">
          <path d="M0 0 C-9 -12 -15 -20 -15 -28 a15 15 0 1 1 30 0 C15 -20 9 -12 0 0 Z" fill="#ffc94d" stroke="#2b1d00" stroke-width="2.5"/>
          <circle cy="-28" r="6" fill="#2b1d00"/></g></g>`;
      }
    });

    svg += `</svg>`;
    this.canvas.innerHTML = svg;
    // bar & chip dirender dulu supaya tinggi area peta sudah final sebelum SVG diukur
    this._renderNav();
    this._renderBar();
    this._fit();
    this.centerOn(cur.x, false);
    this._updateActiveChip();
  }

  /** Ukuran SVG mengikuti tinggi area peta; lebar proporsional (peta bergulir horizontal). */
  _fit() {
    const svg = this.canvas.querySelector('svg');
    if (!svg) return;
    const h = Math.max(320, this.scroll.clientHeight || 420);
    svg.setAttribute('height', h);
    svg.setAttribute('width', Math.round((h * this.totalW) / this.VB_H));
  }

  _scale() {
    const svg = this.canvas.querySelector('svg');
    const w = svg ? parseFloat(svg.getAttribute('width')) : this.totalW;
    return w / this.totalW;
  }

  centerOn(worldX, smooth) {
    const left = worldX * this._scale() - this.scroll.clientWidth / 2;
    this.scroll.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
  }

  _renderNav() {
    const save = this.game.save;
    this.nav.innerHTML = '';
    this.regions.forEach((r, i) => {
      const ch = r.chapter;
      const any = ch.stages.some((st) => save.isStageUnlocked(st.id));
      const stars = ch.stages.reduce((a, st) => a + (save.data.stageStars[st.id] || 0), 0);
      const b = document.createElement('button');
      b.className = `wm-chip${any ? '' : ' locked'}`;
      b.dataset.region = i;
      b.dataset.biome = ch.isSecret ? 'void' : ch.biome;
      b.innerHTML = `<span class="wm-dot"></span><span>${ch.isSecret ? 'Secret' : `Chapter ${ch.id}`}</span><span class="wm-chip-stars">${any ? `★ ${stars}/${ch.stages.length * 3}` : '🔒'}</span>`;
      b.addEventListener('click', () => {
        this.game.audio.playSfx('click');
        this.centerOn(r.x0 + r.w / 2, true);
      });
      this.nav.appendChild(b);
    });
  }

  _renderBar() {
    const save = this.game.save;
    const n = this.nodes.find((x) => x.stage.id === this.selectedStageId);
    if (!n) { this.bar.innerHTML = ''; return; }
    const id = n.stage.id;
    const unlocked = save.isStageUnlocked(id);
    const stars = save.data.stageStars[id] || 0;
    const best = save.data.stageBestScores[id] || 0;
    const kicker = n.chapter.isSecret ? 'Secret chapter' : `Chapter ${n.chapter.id}`;
    this.bar.innerHTML = `
      <div class="wm-bar-info">
        <span class="wm-bar-kicker">${kicker} · Stage ${id}</span>
        <h3>${this._cleanName(n.stage.name)}</h3>
      </div>
      <div class="wm-bar-stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></div>
      <div class="wm-bar-tags">
        ${n.isBoss ? '<span class="pixel-badge badge-red">Boss stage</span>' : ''}
        <span class="stage-tag">${n.stage.waves.length} waves</span>
        <span class="stage-tag">${n.stage.startGold}g to start</span>
        <span class="stage-tag">${n.stage.paths.length} lane${n.stage.paths.length > 1 ? 's' : ''}</span>
        ${best > 0 ? `<span class="stage-tag">Best ${best}</span>` : ''}
        ${n.stage.tutorial ? '<span class="stage-tag">Tutorial</span>' : ''}
      </div>
      <button id="wm-deploy" class="pixel-btn pixel-btn-primary wm-deploy" ${unlocked ? '' : 'disabled'}>${unlocked ? 'Deploy' : 'Locked'}</button>`;
    const btn = this.bar.querySelector('#wm-deploy');
    btn.addEventListener('click', () => this._deploy(id));
  }

  _deploy(id) {
    if (!this.game.save.isStageUnlocked(id)) return;
    this.game.audio.playSfx('click');
    this.game.startCampaignStage(id);
  }

  _select(id, focus) {
    this.selectedStageId = id;
    this.canvas.querySelectorAll('.wm-node').forEach((el) => {
      el.classList.toggle('selected', el.dataset.stage === id);
    });
    this._renderBar();
    if (focus) {
      const n = this.nodes.find((x) => x.stage.id === id);
      if (n) this.centerOn(n.x, true);
    }
  }

  _lockedHint(node) {
    if (node.chapter.isSecret) return 'Unlock with 12 stars or 4 reactions.';
    const idx = this.nodes.indexOf(node);
    const prev = this.nodes[idx - 1];
    return prev ? `Clear stage ${prev.stage.id} first.` : 'Locked.';
  }

  _updateActiveChip() {
    if (!this.regions.length) return;
    const mid = (this.scroll.scrollLeft + this.scroll.clientWidth / 2) / this._scale();
    let active = 0;
    this.regions.forEach((r, i) => { if (mid >= r.x0) active = i; });
    this.nav.querySelectorAll('.wm-chip').forEach((c, i) => c.classList.toggle('active', i === active));
    this.btnPrev.disabled = this.scroll.scrollLeft <= 4;
    this.btnNext.disabled = this.scroll.scrollLeft >= this.scroll.scrollWidth - this.scroll.clientWidth - 4;
  }

  /* ====================== INTERAKSI ====================== */

  _bindEvents() {
    if (!this.scroll) return;

    // pilih node (klik) & deploy (klik ganda)
    this.canvas.addEventListener('click', (e) => {
      if (this._suppressClick) return;
      const el = e.target.closest('.wm-node');
      if (!el) return;
      const node = this.nodes.find((n) => n.stage.id === el.dataset.stage);
      if (!node) return;
      this.game.audio.playSfx('click');
      this._select(node.stage.id, false);
      if (!this.game.save.isStageUnlocked(node.stage.id)) this.ui.showToast(this._lockedHint(node));
    });
    this.canvas.addEventListener('dblclick', (e) => {
      const el = e.target.closest('.wm-node');
      if (el) this._deploy(el.dataset.stage);
    });
    this.canvas.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = e.target.closest && e.target.closest('.wm-node');
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      this._select(el.dataset.stage, true);
    });

    // geser dengan drag
    let drag = null;
    this.scroll.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, left: this.scroll.scrollLeft, moved: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; this.scroll.classList.add('dragging'); }
      if (drag.moved) this.scroll.scrollLeft = drag.left - dx;
    });
    const end = () => {
      if (drag && drag.moved) {
        this._suppressClick = true;
        setTimeout(() => { this._suppressClick = false; }, 0);
      }
      drag = null;
      this.scroll.classList.remove('dragging');
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);

    // roda mouse vertikal → geser horizontal
    this.scroll.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      e.preventDefault();
      this.scroll.scrollLeft += e.deltaY;
    }, { passive: false });

    this.scroll.addEventListener('scroll', () => {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this._updateActiveChip(); });
    });

    // tombol panah: lompat ke chapter sebelum/sesudah
    const hop = (dir) => {
      const mid = (this.scroll.scrollLeft + this.scroll.clientWidth / 2) / this._scale();
      let idx = 0;
      this.regions.forEach((r, i) => { if (mid >= r.x0) idx = i; });
      const t = this.regions[Math.max(0, Math.min(this.regions.length - 1, idx + dir))];
      this.game.audio.playSfx('click');
      this.centerOn(t.x0 + t.w / 2, true);
    };
    this.btnPrev.addEventListener('click', () => hop(-1));
    this.btnNext.addEventListener('click', () => hop(1));

    // keyboard panah kiri/kanan saat peta aktif
    window.addEventListener('keydown', (e) => {
      const screen = document.getElementById('screen-chapters');
      if (!screen || !screen.classList.contains('active')) return;
      if (e.key === 'ArrowRight') this.scroll.scrollBy({ left: 260, behavior: 'smooth' });
      else if (e.key === 'ArrowLeft') this.scroll.scrollBy({ left: -260, behavior: 'smooth' });
    });

    // ukuran area peta berubah (resize jendela, bar bawah berubah tinggi, dll):
    // sesuaikan SVG dan pertahankan titik tengah yang sedang dilihat
    if (window.ResizeObserver) {
      this._lastH = 0;
      this._lastW = 0;
      new ResizeObserver(() => {
        const screen = document.getElementById('screen-chapters');
        if (!screen || !screen.classList.contains('active') || !this.totalW) return;
        const h = this.scroll.clientHeight, w = this.scroll.clientWidth;
        if (h === this._lastH && w === this._lastW) return;
        this._lastH = h; this._lastW = w;
        const worldMid = (this.scroll.scrollLeft + w / 2) / this._scale();
        this._fit();
        this.centerOn(worldMid, false);
        this._updateActiveChip();
      }).observe(this.scroll);
    }
  }
};
