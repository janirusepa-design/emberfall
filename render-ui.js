
"use strict";

const CREATURES = {
  rat(ctx, r, e, body, edge) {
    const step = Math.sin(e.bob * 3.4);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.7);
    ctx.quadraticCurveTo(r * 0.75, r * 1.35 + step * 2, r * 0.15, r * 1.95);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineWidth = 2;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.5, r * 0.15);
      ctx.lineTo(sx * r * 0.8, r * 0.75 + step * sx * 1.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.62, r * 0.85, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.5);
    ctx.lineTo(0, -r * 1.15);
    ctx.lineTo(r * 0.3, -r * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.42, -r * 0.45, r * 0.26, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
  },

  husk(ctx, r, e, body, edge) {
    const sway = Math.sin(e.bob * 1.5) * r * 0.12;
    const torso = [[-0.66, 0.95], [-0.74, -0.2], [0.74, -0.2], [0.66, 0.95]];
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.62, -r * 0.15);
      ctx.quadraticCurveTo(sx * r * 0.95, r * 0.5, sx * r * 0.7 + sway, r * 1.15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(torso[0][0] * r, torso[0][1] * r);
    ctx.lineTo(torso[1][0] * r, torso[1][1] * r);
    ctx.quadraticCurveTo(0, -r * 0.62, torso[2][0] * r, torso[2][1] * r);
    ctx.lineTo(torso[3][0] * r, torso[3][1] * r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(sway * 0.5, -r * 0.72, r * 0.4, r * 0.46, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
  },

  slinger(ctx, r, e, body, edge) {
    const wind = Math.sin(e.age * 2.2) * 0.5;
    ctx.lineWidth = 2; ctx.strokeStyle = edge;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.1);
    ctx.lineTo(r * 0.95, -r * 0.75 + wind * r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 1.02, -r * 0.85 + wind * r * 0.3, r * 0.2, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 1.0);
    ctx.lineTo(-r * 0.56, -r * 0.3);
    ctx.lineTo(0, -r * 0.55);
    ctx.lineTo(r * 0.56, -r * 0.3);
    ctx.lineTo(r * 0.5, r * 1.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.1 + i * r * 0.3);
      ctx.lineTo(r * 0.4, -r * 0.1 + i * r * 0.3);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.85, r * 0.36, r * 0.4, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
  },

  sapper(ctx, r, e, body, edge) {
    const swell = 1 + Math.sin(e.age * 5) * 0.06;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.92 * swell, r * 0.86 * swell, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = withAlpha(edge, 0.9);
    ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.42, -r * 0.55);
      ctx.quadraticCurveTo(i * r * 0.62, r * 0.1, i * r * 0.36, r * 0.7);
      ctx.stroke();
    }
    ctx.lineWidth = 2; ctx.strokeStyle = edge;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.45, r * 0.75);
      ctx.lineTo(sx * r * 0.6, r * 1.2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(0, -r * 1.3);
    ctx.stroke();
  },

  brute(ctx, r, e, body, edge) {
    const heave = Math.sin(e.bob * 1.8) * r * 0.06;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.15 + heave);
    ctx.quadraticCurveTo(-r * 1.05, -r * 0.75, -r * 0.5, -r * 0.7);
    ctx.lineTo(r * 0.5, -r * 0.7);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.75, r * 0.95, -r * 0.15 + heave);
    ctx.lineTo(r * 0.7, r * 0.95);
    ctx.lineTo(-r * 0.7, r * 0.95);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.92, -r * 0.05 + heave, r * 0.34, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.3, 0, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.72);
    ctx.lineTo(0, -r * 1.15);
    ctx.lineTo(r * 0.3, -r * 0.72);
    ctx.stroke();
  },

  wisp(ctx, r, e, body, edge) {
    const f = 0.85 + Math.sin(e.age * 9) * 0.15;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25 * f);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, r * 0.34, r * 0.55);
    ctx.quadraticCurveTo(0, r * 0.95, -r * 0.34, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r * 1.25 * f);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = withAlpha('#ffffff', 0.75);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.2, r * 0.34 * f, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = withAlpha(edge, 0.55);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const a = e.age * 2 + i * 2.1;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.3, r * 0.7 + Math.sin(a) * r * 0.3, 1.1, 0, TAU);
      ctx.stroke();
    }
  },

  cinder(ctx, r, e, body, edge) {
    const drift = Math.sin(e.bob * 1.2) * r * 0.08;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.5, -r * 0.85, r * 1.05);
    ctx.lineTo(r * 0.85, r * 1.05);
    ctx.quadraticCurveTo(r * 0.55, -r * 0.5, 0, -r * 0.95);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.6);
    ctx.quadraticCurveTo(0, -r * 0.3, r * 0.3, -r * 0.6);
    ctx.quadraticCurveTo(0, -r * 0.95, -r * 0.3, -r * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#120a06'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = withAlpha(edge, 0.95);
    ctx.beginPath();
    ctx.arc(0, -r * 0.6, r * 0.12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.8;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.45, -r * 0.1);
      ctx.quadraticCurveTo(sx * r * 0.95, -r * 0.35 + drift, sx * r * 0.8, -r * 0.8 + drift);
      ctx.stroke();
    }
  },

  stalker(ctx, r, e, body, edge) {
    const creep = Math.sin(e.bob * 2.6);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.7;
    for (let i = 0; i < 4; i++) {
      const sx = i < 2 ? -1 : 1;
      const k = (i % 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.35, -r * 0.1 + k * r * 0.5);
      ctx.quadraticCurveTo(sx * r * 1.35, -r * 0.6 + creep * 2 * (i % 2 ? 1 : -1),
                           sx * r * 1.05, r * 0.85 + k * r * 0.3);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.0);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.1, r * 0.3, r * 0.9);
    ctx.lineTo(-r * 0.3, r * 0.9);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.1, 0, -r * 1.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = withAlpha(edge, 0.95);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc((i % 2 ? 1 : -1) * r * 0.18, -r * 0.62 + Math.floor(i / 2) * r * 0.24,
              r * 0.09, 0, TAU);
      ctx.fill();
    }
  },

  gloom(ctx, r, e, body, edge) {
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU;
      const wob = 1 + Math.sin(a * 3 + e.age * 2.2) * 0.16 + Math.sin(a * 5 - e.age) * 0.08;
      const px = Math.cos(a) * r * wob;
      const py = Math.sin(a) * r * wob * 0.92;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = withAlpha(edge, 0.4);
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.4, r * 0.7);
      ctx.quadraticCurveTo(i * r * 0.55, r * 1.2 + Math.sin(e.age * 3 + i) * 3, i * r * 0.3, r * 1.6);
      ctx.stroke();
    }
    ctx.fillStyle = withAlpha('#cfe4ef', 0.92);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.28, -r * 0.18, r * 0.11, r * 0.16, 0, 0, TAU);
      ctx.fill();
    }
  },

  snuffer(ctx, r, e, body, edge) {
    const reach = Math.sin(e.bob * 1.6) * r * 0.12;
    ctx.lineWidth = 1.8; ctx.strokeStyle = edge;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.3, -r * 0.1);
      ctx.quadraticCurveTo(sx * r * 0.95, r * 0.3 + reach, sx * r * 0.75, r * 1.25);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, r * 1.0);
    ctx.lineTo(-r * 0.4, -r * 0.35);
    ctx.lineTo(r * 0.4, -r * 0.35);
    ctx.lineTo(r * 0.34, r * 1.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.lineTo(r * 0.62, -r * 0.4);
    ctx.lineTo(-r * 0.62, -r * 0.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = withAlpha(edge, 0.5);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.quadraticCurveTo(r * 0.3, -r * 1.8, 0, -r * 2.1);
    ctx.stroke();
  },

  warden(ctx, r, e, body, edge) {
    const breathe = Math.sin(e.bob * 1.3) * r * 0.04;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.5);
    ctx.quadraticCurveTo(-r * 1.15, r * 0.4, -r * 0.9, r * 1.15);
    ctx.lineTo(r * 0.9, r * 1.15);
    ctx.quadraticCurveTo(r * 1.15, r * 0.4, r * 0.55, -r * 0.5);
    ctx.closePath();
    ctx.fillStyle = mixHex(body, '#000000', 0.35); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.45 + breathe);
    ctx.lineTo(r * 0.6, -r * 0.45 + breathe);
    ctx.lineTo(r * 0.5, r * 0.75);
    ctx.lineTo(-r * 0.5, r * 0.75);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.95);
    ctx.lineTo(r * 0.28, -r * 0.95);
    ctx.lineTo(r * 0.34, -r * 0.55);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.92);
    ctx.lineTo(-r * 0.72, -r * 1.35);
    ctx.moveTo(r * 0.28, -r * 0.92);
    ctx.lineTo(r * 0.72, -r * 1.35);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(edge, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 0.85, -r * 1.1);
    ctx.lineTo(r * 0.75, r * 1.0);
    ctx.stroke();
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(r * 0.86, -r * 1.2, r * 0.16, 0, TAU);
    ctx.fill();
  },
};

const CHUNK = 16;
const CHUNK_CAP = 28;

const Renderer = {
  chunks: new Map(),
  chunkPool: [],
  canvas: null,
  ctx: null,
  lightCanvas: null,
  lightCtx: null,
  minimap: null,
  miniCtx: null,
  dpr: 1,
  w: 0,
  h: 0,
  torchPhase: 0,

  init() {
    this.canvas = $('stage');
    this.ctx = this.canvas.getContext('2d', { alpha: false });

    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');

    this.pxCanvas = document.createElement('canvas');
    this.pxCtx = this.pxCanvas.getContext('2d', { alpha: false });

    this.pxCanvas = document.createElement('canvas');
    this.pxCtx = this.pxCanvas.getContext('2d', { alpha: false });

    this.minimap = $('minimap');
    this.miniCtx = this.minimap.getContext('2d');

    this.canFilter = typeof this.ctx.filter === 'string';
    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;

    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';

    this.lightCanvas.width = Math.max(1, Math.floor(this.w / CFG.LIGHT_RES));
    this.lightCanvas.height = Math.max(1, Math.floor(this.h / CFG.LIGHT_RES));

    this.pw = Math.max(1, Math.ceil(this.w / CFG.PIXEL));
    this.ph = Math.max(1, Math.ceil(this.h / CFG.PIXEL));
    this.pxCanvas.width = this.pw;
    this.pxCanvas.height = this.ph;
    this.pxCtx.imageSmoothingEnabled = false;
    this.ctx.imageSmoothingEnabled = false;

    this.pw = Math.max(1, Math.ceil(this.w / CFG.PIXEL));
    this.ph = Math.max(1, Math.ceil(this.h / CFG.PIXEL));
    this.pxCanvas.width = this.pw;
    this.pxCanvas.height = this.ph;
    this.pxCtx.imageSmoothingEnabled = false;
    this.ctx.imageSmoothingEnabled = false;

    baseZoom = clamp(Math.min(this.w, this.h) / 940, 0.58, 1.05);
    if (G.state === 'playing') Camera.targetZoom = baseZoom;
  },

  draw(dt) {
    const ctx = this.ctx;
    const d = G.dungeon;
    if (!d) return;

    this.torchPhase += dt;

    const pl = G.player;
    if (pl && !pl.dead && ParticlePool.count < 500 && fxRand.bool(dt * 14)) {
      const a = fxRand.angle();
      const r = fxRand.float(40, pl.torchRadius() * 0.8);
      emit({
        x: pl.x + Math.cos(a) * r, y: pl.y + Math.sin(a) * r,
        vx: fxRand.gauss(0, 9), vy: -fxRand.float(3, 13),
        life: fxRand.float(1.6, 3.2), size: fxRand.float(0.7, 1.7), endSize: 0,
        colour: '#d8c9a8', shape: 'dot', drag: 0.995, glow: 0.35, fade: 'inout',
      });
    }

    const px = this.pxCtx;
    px.setTransform(1, 0, 0, 1, 0, 0);
    px.imageSmoothingEnabled = false;
    px.save();
    px.scale(1 / CFG.PIXEL, 1 / CFG.PIXEL);

    px.fillStyle = d.theme.mood;
    px.fillRect(0, 0, this.w, this.h);

    px.save();
    px.translate(this.w / 2, this.h / 2);
    px.scale(Camera.zoom, Camera.zoom);
    px.translate(-Camera.renderX, -Camera.renderY);

    const view = this.viewBounds();

    this.paintFloor(px, d, view);
    this.paintFixtures(px, d, view);
    this.drawDecals(px, view);
    this.drawDrips(px);

    px.restore();
    px.restore();

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.pxCanvas, 0, 0, this.pw, this.ph, 0, 0, this.w, this.h);

    ctx.imageSmoothingEnabled = true;
    ctx.save();
    ctx.translate(this.w / 2, this.h / 2);
    ctx.scale(Camera.zoom, Camera.zoom);
    ctx.translate(-Camera.renderX, -Camera.renderY);

    this.drawHazards(ctx);
    this.drawPickups(ctx);
    this.dropShadows(ctx);
    this.drawEnemies(ctx);
    this.drawAllies(ctx);
    this.drawPlayer(ctx);
    this.drawProjectiles(ctx);
    this.drawThrown(ctx);
    this.drawBeams(ctx);
    this.drawParticles(ctx);
    this.drawFloats(ctx);
    this.drawTelegraphs(ctx);

    ctx.restore();

    this.layLight(ctx, d);
    this.edgeMarkers(ctx);

    ctx.restore();

    if (G.mapOpen) this.paintMinimap(d);
  },

  viewBounds() {
    const halfW = (this.w / 2) / Camera.zoom;
    const halfH = (this.h / 2) / Camera.zoom;
    const pad = CFG.TILE * 2;
    return {
      x0: Math.floor((Camera.renderX - halfW - pad) / CFG.TILE),
      y0: Math.floor((Camera.renderY - halfH - pad) / CFG.TILE),
      x1: Math.ceil((Camera.renderX + halfW + pad) / CFG.TILE),
      y1: Math.ceil((Camera.renderY + halfH + pad) / CFG.TILE),
      left: Camera.renderX - halfW - pad,
      top: Camera.renderY - halfH - pad,
      right: Camera.renderX + halfW + pad,
      bottom: Camera.renderY + halfH + pad,
    };
  },

  dropChunk(tx, ty) {
    const key = ((tx / CHUNK) | 0) + ',' + ((ty / CHUNK) | 0);
    const c = this.chunks.get(key);
    if (c) { this.chunks.delete(key); this.chunkPool.push(c); }
  },

  resetChunks() {
    for (const c of this.chunks.values()) this.chunkPool.push(c);
    this.chunks.clear();
  },

  getChunk(cx, cy, d) {
    const key = cx + ',' + cy;
    let c = this.chunks.get(key);
    if (c) return c;

    c = this.chunkPool.pop();
    if (!c) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = CHUNK * CFG.TILE;
      c = { cv, cx: cv.getContext('2d') };
    }
    c.cx.clearRect(0, 0, CHUNK * CFG.TILE, CHUNK * CFG.TILE);
    this.bakeChunk(c.cx, cx, cy, d);
    this.chunks.set(key, c);

    if (this.chunks.size > CHUNK_CAP) {
      const oldest = this.chunks.keys().next().value;
      const dead = this.chunks.get(oldest);
      this.chunks.delete(oldest);
      this.chunkPool.push(dead);
    }
    return c;
  },

  bakeChunk(g, ccx, ccy, d) {
    const S = CFG.TILE;
    const th = d.theme;
    const ox = ccx * CHUNK, oy = ccy * CHUNK;

    for (let ly = 0; ly < CHUNK; ly++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const tx = ox + lx, ty = oy + ly;
        if (!d.inBounds(tx, ty)) continue;
        const i = d.idx(tx, ty);
        const t = d.tiles[i];
        if (t === T.VOID) continue;

        const x = lx * S, y = ly * S;
        const v = d.variant[i];
        const solid = isSolid(t);

        if (!solid) {
          const grain = fbm(tx * 0.63, ty * 0.63, 3);
          g.fillStyle = shade(th.floor, 1.0 + grain * 0.7);
          g.fillRect(x, y, S + 1, S + 1);

          g.fillStyle = withAlpha(th.accent, 0.05 + (v / 255) * 0.05);
          for (let k = 0; k < 5; k++) {
            const px = x + ((v * (k + 3) * 37) % S);
            const py = y + ((v * (k + 7) * 53) % S);
            g.fillRect(px, py, 1 + (k % 2), 1 + (k % 2));
          }
          if (v > 224) {
            g.strokeStyle = withAlpha('#cfd6d0', 0.07);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(x, y + (v % S));
            g.lineTo(x + S, y + ((v * 3) % S));
            g.stroke();
          }

          if (v > 96) {
            g.strokeStyle = 'rgba(0,0,0,0.16)';
            g.lineWidth = 1;
            const off = ((tx * 7 + ty * 13) % 5) - 2;
            g.beginPath();
            g.moveTo(x, y + S * 0.5 + off);
            g.lineTo(x + S, y + S * 0.5 + off);
            g.stroke();
            g.beginPath();
            const vx = x + ((ty % 2) ? S * 0.34 : S * 0.68) + off;
            g.moveTo(vx, y + S * 0.5 + off);
            g.lineTo(vx, y + S);
            g.stroke();
          }

          const wet = d.get(tx + 1, ty) === T.WATER || d.get(tx - 1, ty) === T.WATER ||
                      d.get(tx, ty + 1) === T.WATER || d.get(tx, ty - 1) === T.WATER;
          if (wet && t !== T.WATER) {
            g.fillStyle = 'rgba(84,112,62,0.22)';
            for (let k = 0; k < 6; k++) {
              const px = x + ((v * (k + 2) * 31) % S);
              const py = y + ((v * (k + 6) * 43) % S);
              g.fillRect(px, py, 2 + (k % 3), 2);
            }
          }

          if (t === T.WATER) {
            g.fillStyle = 'rgba(24,50,64,0.82)';
            g.fillRect(x, y, S + 1, S + 1);
          }
          if (t === T.CRACK) {
            g.strokeStyle = shade(th.floor, 0.52);
            g.lineWidth = 1.3;
            g.beginPath();
            const mx = x + S * 0.5, my = y + S * 0.5;
            for (let k = 0; k < 3; k++) {
              const a = (v / 255) * TAU + k * 2.1;
              g.moveTo(mx, my);
              g.lineTo(mx + Math.cos(a) * S * 0.42, my + Math.sin(a) * S * 0.38);
            }
            g.stroke();
          }
          if (t === T.SPIKE) {
            g.fillStyle = shade(th.floor, 0.6);
            g.fillRect(x + 4, y + 4, S - 8, S - 8);
            g.fillStyle = withAlpha('#b9b0a0', 0.8);
            for (let k = 0; k < 4; k++) {
              const px = x + 8 + (k % 2) * (S - 16);
              const py = y + 8 + ((k / 2) | 0) * (S - 16);
              g.beginPath();
              g.moveTo(px, py + 6);
              g.lineTo(px + 3, py - 3);
              g.lineTo(px + 6, py + 6);
              g.closePath();
              g.fill();
            }
          }

          g.fillStyle = 'rgba(0,0,0,0.34)';
          if (isSolid(d.get(tx, ty - 1))) g.fillRect(x, y, S + 1, 7);
          if (isSolid(d.get(tx, ty + 1))) g.fillRect(x, y + S - 5, S + 1, 6);
          if (isSolid(d.get(tx - 1, ty))) g.fillRect(x, y, 6, S + 1);
          if (isSolid(d.get(tx + 1, ty))) g.fillRect(x + S - 5, y, 6, S + 1);
          g.fillStyle = 'rgba(0,0,0,0.24)';
          if (isSolid(d.get(tx - 1, ty - 1))) g.fillRect(x, y, 8, 8);
          if (isSolid(d.get(tx + 1, ty - 1))) g.fillRect(x + S - 7, y, 8, 8);
          continue;
        }

        const openBelow = !isSolid(d.get(tx, ty + 1)) && d.get(tx, ty + 1) !== T.VOID;
        const grain = fbm(tx * 0.5, ty * 0.5, 3);
        g.fillStyle = shade(th.wall, 0.72 + grain * 0.6);

        g.beginPath();
        const jag = (px, py, seed) => (noise1(px * 1.7 + py * 3.1 + seed) - 0.5) * 13;
        g.moveTo(x + jag(tx, ty, 1), y + jag(tx, ty, 2));
        g.lineTo(x + S + jag(tx + 1, ty, 1), y + jag(tx + 1, ty, 2));
        g.lineTo(x + S + jag(tx + 1, ty + 1, 3), y + S + jag(tx + 1, ty + 1, 4));
        g.lineTo(x + jag(tx, ty + 1, 3), y + S + jag(tx, ty + 1, 4));
        g.closePath();
        g.fill();

        g.fillStyle = withAlpha('#000', 0.2);
        for (let k = 0; k < 7; k++) {
          const px = x + ((v * (k + 2) * 29) % S);
          const py = y + ((v * (k + 5) * 41) % S);
          g.fillRect(px, py, 2 + (k % 3), 1 + (k % 2));
        }

        const courses = 2;
        const ch = S / courses;
        for (let cRow = 0; cRow < courses; cRow++) {
          const stagger = ((ty * courses + cRow) % 2) * (S * 0.28);
          const per = 2;
          for (let cCol = -1; cCol <= per; cCol++) {
            const bw = S / per;
            const bx = x + cCol * bw + stagger;
            const by = y + cRow * ch;
            const jitter = ((v * (cRow + 2) * (cCol + 5) * 13) % 5) - 2;
            const lit = 0.86 + (((v * (cCol + 3) * 7) % 20) / 100);
            g.fillStyle = shade(th.wall, (0.72 + grain * 0.6) * lit);
            g.beginPath();
            const bx0 = Math.max(x, bx + 1.2), bx1 = Math.min(x + S, bx + bw - 1.2);
            if (bx1 - bx0 < 2) continue;
            g.moveTo(bx0, by + 1.4 + jitter * 0.2);
            g.lineTo(bx1, by + 1.2);
            g.lineTo(bx1, by + ch - 1.6);
            g.lineTo(bx0, by + ch - 1.3 + jitter * 0.2);
            g.closePath();
            g.fill();
            g.strokeStyle = withAlpha('#ffffff', 0.045);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(bx0, by + 1.6);
            g.lineTo(bx1, by + 1.4);
            g.stroke();
          }
        }

        if (openBelow) {
          const face = g.createLinearGradient(0, y + S - 15, 0, y + S + 2);
          face.addColorStop(0, shade(th.wall, 0.42));
          face.addColorStop(0.7, shade(th.wall, 0.9));
          face.addColorStop(1, withAlpha(th.accent, 0.34));
          g.fillStyle = face;
          g.fillRect(x, y + S - 15, S + 1, 16);

          if (v > 150) {
            g.fillStyle = shade(th.wall, 0.7);
            const spikes = 1 + (v % 3);
            for (let k = 0; k < spikes; k++) {
              const px = x + 5 + ((v * (k + 3) * 17) % (S - 10));
              const len = 5 + ((v * (k + 1) * 7) % 13);
              g.beginPath();
              g.moveTo(px - 3, y + S);
              g.lineTo(px + 3, y + S);
              g.lineTo(px, y + S + len);
              g.closePath();
              g.fill();
            }
          }
        }
        if (!isSolid(d.get(tx, ty - 1)) && d.get(tx, ty - 1) !== T.VOID) {
          g.fillStyle = 'rgba(0,0,0,0.4)';
          g.fillRect(x, y, S + 1, 5);
        }
      }
    }
  },

  paintFloor(ctx, d, view) {
    const S = CFG.TILE;
    const c0x = Math.max(0, (view.x0 / CHUNK) | 0);
    const c0y = Math.max(0, (view.y0 / CHUNK) | 0);
    const c1x = Math.min(((d.w - 1) / CHUNK) | 0, (view.x1 / CHUNK) | 0);
    const c1y = Math.min(((d.h - 1) / CHUNK) | 0, (view.y1 / CHUNK) | 0);

    for (let cy = c0y; cy <= c1y; cy++) {
      for (let cx = c0x; cx <= c1x; cx++) {
        const chunk = this.getChunk(cx, cy, d);
        ctx.drawImage(chunk.cv, cx * CHUNK * S, cy * CHUNK * S);
      }
    }
  },

  paintFixtures(ctx, d, view) {
    const S = CFG.TILE;
    const th = d.theme;

    for (const f of d.fixtures) {
      if (f.tx < view.x0 || f.tx > view.x1 || f.ty < view.y0 || f.ty > view.y1) continue;
      if (!d.explored[d.idx(f.tx, f.ty)]) continue;
      const x = f.tx * S, y = f.ty * S;

      switch (d.get(f.tx, f.ty)) {
        case T.WATER: {
          const wob = Math.sin(this.torchPhase * 1.5 + f.tx * 0.7 + f.ty * 0.4);
          ctx.strokeStyle = withAlpha('#7fc0d8', 0.13 + wob * 0.07);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + S * 0.42 + wob * 3);
          ctx.lineTo(x + S - 3, y + S * 0.56 + wob * 2);
          ctx.stroke();
          break;
        }
        case T.STAIRS: {
          const pulse = 0.6 + Math.sin(this.torchPhase * 2.4) * 0.25;
          const cx = x + S / 2, cy = y + S / 2;
          const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, S * 1.5);
          halo.addColorStop(0, withAlpha(PAL.frost, 0.4 * pulse));
          halo.addColorStop(1, withAlpha(PAL.frost, 0));
          ctx.fillStyle = halo;
          ctx.fillRect(x - S, y - S, S * 3, S * 3);

          ctx.fillStyle = 'rgba(4,8,12,0.72)';
          ctx.fillRect(x + 3, y + 3, S - 6, S - 6);
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = withAlpha(PAL.frost, (0.22 + k * 0.18) * pulse);
            ctx.fillRect(x + 5 + k * 1.5, y + 5 + k * (S - 10) / 4, S - 10 - k * 3, (S - 12) / 4);
          }
          ctx.strokeStyle = withAlpha('#eaf6ff', 0.75 * pulse);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - S * 0.2, cy + S * 0.02);
          ctx.lineTo(cx, cy + S * 0.24);
          ctx.lineTo(cx + S * 0.2, cy + S * 0.02);
          ctx.stroke();
          break;
        }
        case T.ALTAR: {
          const pulse = 0.6 + Math.sin(this.torchPhase * 1.8) * 0.25;
          ctx.fillStyle = shade(th.wall, 1.5);
          ctx.fillRect(x + 5, y + 8, S - 10, S - 12);
          ctx.fillStyle = withAlpha(PAL.gold, pulse);
          ctx.beginPath();
          ctx.arc(x + S / 2, y + S * 0.42, 5 + Math.sin(this.torchPhase * 3) * 1.2, 0, TAU);
          ctx.fill();
          break;
        }
        case T.CHEST: {
          const open = G.openedChests.has(f.tx + ',' + f.ty);
          const bw = S - 12, bx = x + 6;
          const wood = open ? shade(th.wall, 0.72) : '#5a3f22';
          const woodHi = open ? shade(th.wall, 0.9) : '#7a5730';
          const iron = open ? shade(th.wall, 0.6) : '#2e2318';
          const brass = open ? shade(th.wall, 0.75) : PAL.gold;

          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(x + S / 2, y + S - 7, bw * 0.52, 4.5, 0, 0, TAU);
          ctx.fill();

          const by = y + (open ? 13 : 15), bh = S - 22;
          ctx.fillStyle = wood;
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = withAlpha('#000', 0.3);
          ctx.fillRect(bx + bw * 0.62, by, bw * 0.38, bh);

          if (open) {
            ctx.fillStyle = shade(th.wall, 0.5);
            ctx.fillRect(bx - 1, y + 5, bw + 2, 7);
            ctx.fillStyle = 'rgba(0,0,0,0.62)';
            ctx.fillRect(bx + 2, by + 2, bw - 4, bh * 0.45);
          } else {
            ctx.fillStyle = woodHi;
            ctx.beginPath();
            ctx.moveTo(bx - 1, by + 1);
            ctx.quadraticCurveTo(x + S / 2, y + 4, bx + bw + 1, by + 1);
            ctx.lineTo(bx + bw + 1, by + 6);
            ctx.lineTo(bx - 1, by + 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bx, by + 6.5);
            ctx.lineTo(bx + bw, by + 6.5);
            ctx.stroke();
          }

          ctx.fillStyle = iron;
          ctx.fillRect(bx + bw * 0.16, by, 3, bh);
          ctx.fillRect(bx + bw * 0.74, by, 3, bh);
          ctx.fillStyle = withAlpha('#ffffff', 0.07);
          ctx.fillRect(bx + bw * 0.16, by, 1, bh);

          ctx.fillStyle = brass;
          const lx = x + S / 2 - 3.5, ly = by + bh * 0.32;
          ctx.fillRect(lx, ly, 7, 7);
          ctx.strokeStyle = brass;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(lx + 3.5, ly, 2.6, PI, 0);
          ctx.stroke();
          if (!open) {
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(lx + 3, ly + 2.5, 1.4, 3);
          }
          break;
        }
      }
    }

    for (const b of d.braziers) {
      if (b.tx < view.x0 || b.tx > view.x1 || b.ty < view.y0 || b.ty > view.y1) continue;
      if (!b.lit || !d.explored[d.idx(b.tx, b.ty)]) continue;
      this.paintBrazier(ctx, b.x, b.y, th, b.tx, b.ty);
    }
  },

  paintBrazier(ctx, cx, cy, th, tx, ty) {
    const flick = 0.7 + noise1(this.torchPhase * 6 + tx * 3 + ty * 7) * 0.6;

    ctx.fillStyle = shade(th.wall, 1.35);
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 10);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.lineTo(cx + 7, cy - 1);
    ctx.lineTo(cx - 7, cy - 1);
    ctx.closePath();
    ctx.fill();

    const grd = ctx.createRadialGradient(cx, cy - 6, 1, cx, cy - 6, 16 * flick);
    grd.addColorStop(0, withAlpha(PAL.gold, 0.95));
    grd.addColorStop(0.4, withAlpha(PAL.ember, 0.7));
    grd.addColorStop(1, withAlpha(PAL.ember, 0));
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 16 * flick, 0, TAU);
    ctx.fill();

    if (fxRand.bool(0.14)) {
      emit({
        x: cx + fxRand.gauss(0, 3), y: cy - 6,
        vx: fxRand.gauss(0, 12), vy: -fxRand.float(28, 62),
        life: fxRand.float(0.5, 1.1), size: fxRand.float(1.6, 3.2), endSize: 0,
        colour: PAL.ember, endColour: PAL.bloodDim, shape: 'dot', drag: 0.96, glow: 1,
      });
    }
  },

  drawDecals(ctx, view) {
    for (const dcl of Decals.list) {
      if (dcl.x < view.left || dcl.x > view.right || dcl.y < view.top || dcl.y > view.bottom) continue;
      const a = clamp01(dcl.life / dcl.maxLife) * 0.9;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(dcl.x, dcl.y);
      ctx.rotate(dcl.rot);
      ctx.scale(1, dcl.squish);
      ctx.fillStyle = dcl.colour;
      ctx.beginPath();
      ctx.arc(0, 0, dcl.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },

  drawHazards(ctx) {
    for (const h of G.hazards) {
      const a = h.alpha;
      ctx.save();
      ctx.globalAlpha = a * 0.5;
      const grd = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, h.r);
      grd.addColorStop(0, withAlpha(h.colour, 0.55));
      grd.addColorStop(0.6, withAlpha(h.colour, 0.24));
      grd.addColorStop(1, withAlpha(h.colour, 0));
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = a * 0.6;
      ctx.strokeStyle = withAlpha(h.colour, 0.5);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * (0.9 + Math.sin(this.torchPhase * 3 + h.x) * 0.05), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawDrips(ctx) {
    if (!G.drips.length) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(150,200,220,0.55)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const dr of G.drips) {
      ctx.moveTo(dr.x, dr.y);
      ctx.lineTo(dr.x, dr.y + clamp(dr.vy * 0.016, 2, 9));
    }
    ctx.stroke();
    ctx.restore();
  },

  drawPickups(ctx) {
    for (const p of G.pickups) {
      const bob = Math.sin(p.bob) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + bob);

      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
      glow.addColorStop(0, withAlpha(p.colour, 0.5));
      glow.addColorStop(1, withAlpha(p.colour, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, TAU);
      ctx.fill();

      if (p.kind === 'embers') {
        ctx.fillStyle = PAL.ember;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'health') {
        ctx.fillStyle = PAL.blood;
        ctx.fillRect(-2.5, -7, 5, 14);
        ctx.fillRect(-7, -2.5, 14, 5);
      } else {
        ctx.rotate(Math.sin(p.bob * 0.7) * 0.25);
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = withAlpha('#ffffff', 0.5);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  dropShadows(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#000';
    const shadow = (e) => {
      if (e.dead) return;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.radius * 0.78, e.radius * 0.9, e.radius * 0.4, 0, 0, TAU);
      ctx.fill();
    };
    for (const e of G.enemies) shadow(e);
    for (const a of G.allies) shadow(a);
    if (G.player && !G.player.dead) shadow(G.player);
    ctx.restore();
  },

  drawEnemies(ctx) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (!this.isLit(e.x, e.y)) continue;
      this.drawCreature(ctx, e);
    }
  },

  isLit(wx, wy) {
    const d = G.dungeon;
    const tx = Math.floor(wx / CFG.TILE);
    const ty = Math.floor(wy / CFG.TILE);
    return d.visibilityAt(tx, ty) > 12;
  },

  drawCreature(ctx, e) {
    const def = e.def;
    const spawn = e.spawnAnim > 0 ? Ease.outBack(1 - e.spawnAnim / 0.35) : 1;
    const r = e.radius * clamp01(spawn);
    const bobY = Math.sin(e.bob * (e.flying ? 1.6 : 1.0)) * (e.flying ? 5 : 1.6);

    ctx.save();
    ctx.translate(e.x, e.y + bobY);

    if (e.telegraph > 0) {
      const t = clamp01(e.telegraph / Math.max(0.1, def.windup || 0.4));
      ctx.save();
      ctx.globalAlpha = 0.35 + (1 - t) * 0.35;
      const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 3);
      g.addColorStop(0, withAlpha(PAL.blood, 0.5));
      g.addColorStop(1, withAlpha(PAL.blood, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (def.glow > 0.1) {
      const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.6);
      g.addColorStop(0, withAlpha(def.accent, 0.34 * def.glow));
      g.addColorStop(1, withAlpha(def.accent, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.6, 0, TAU);
      ctx.fill();
    }

    if (e.bold) {
      const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.4);
      g.addColorStop(0, 'rgba(6,10,16,0.75)');
      g.addColorStop(1, 'rgba(6,10,16,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.4, 0, TAU);
      ctx.fill();
    }

    ctx.rotate(e.facing + PI / 2);

    let body = e.flash > 0 ? mixHex(def.colour, '#ffffff', e.flash * 0.85) : def.colour;
    let edge = e.flash > 0 ? '#ffffff' : def.accent;
    if (e.bold && e.flash <= 0) {
      body = mixHex(def.colour, '#05080c', 0.45);
      edge = '#6f7f8e';
    }
    if (e.stagger > 0 && e.flash <= 0) edge = PAL.gold;

    ctx.fillStyle = body;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;

    const art = e.isBoss ? null : CREATURES[e.defId];
    if (art) {
      art(ctx, r, e, body, edge);
    } else {
      this.creatureShape(ctx, def.shape || 'hex', r, e);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(-PI / 2);
      ctx.fillStyle = withAlpha(edge, 0.95);
      ctx.beginPath();
      ctx.arc(r * 0.45, 0, Math.max(1.6, r * 0.16), 0, TAU);
      ctx.fill();
    }

    ctx.restore();

    this.statusRing(ctx, e, r);

    if (e.hp < e.hpMax && !e.isBoss) {
      const w = r * 2.4;
      const y = e.y - r - 11;
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(e.x - w / 2, y, w, 4);
      ctx.fillStyle = e.hpFrac > 0.5 ? PAL.venom : e.hpFrac > 0.22 ? PAL.gold : PAL.blood;
      ctx.fillRect(e.x - w / 2, y, w * e.hpFrac, 4);
    }
    if (e.guardMax > 0 && !e.isBoss) {
      const w = r * 2.4;
      const y = e.y - r - 17;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(e.x - w / 2, y, w, 3);
      ctx.fillStyle = e.guard > 0 ? '#9fb4c6' : PAL.gold;
      ctx.fillRect(e.x - w / 2, y, w * (e.guard > 0 ? e.guardFrac : 1), 3);
    }
  },

  creatureShape(ctx, shape, r, e) {
    ctx.beginPath();
    switch (shape) {
      case 'quad':
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();
        break;
      case 'tri':
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.88, r * 0.72);
        ctx.lineTo(-r * 0.88, r * 0.72);
        ctx.closePath();
        break;
      case 'block':
        ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
        break;
      case 'round':
        ctx.arc(0, 0, r, 0, TAU);
        break;
      case 'blade':
        ctx.moveTo(0, -r * 1.25);
        ctx.lineTo(r * 0.55, 0);
        ctx.lineTo(0, r * 0.85);
        ctx.lineTo(-r * 0.55, 0);
        ctx.closePath();
        break;
      case 'star': {
        const spikes = 6;
        for (let i = 0; i < spikes * 2; i++) {
          const rad = i % 2 === 0 ? r : r * 0.48;
          const a = (i / (spikes * 2)) * TAU - PI / 2 + (e ? e.age * 0.8 : 0);
          const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      }
      case 'bell':
        ctx.moveTo(-r * 0.9, r * 0.8);
        ctx.quadraticCurveTo(-r * 0.9, -r, 0, -r);
        ctx.quadraticCurveTo(r * 0.9, -r, r * 0.9, r * 0.8);
        ctx.closePath();
        break;
      case 'heart': {
        const s = r / 16;
        ctx.moveTo(0, 12 * s);
        ctx.bezierCurveTo(-18 * s, -2 * s, -12 * s, -16 * s, 0, -8 * s);
        ctx.bezierCurveTo(12 * s, -16 * s, 18 * s, -2 * s, 0, 12 * s);
        ctx.closePath();
        break;
      }
      default: {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU - PI / 2;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
    }
  },

  statusRing(ctx, e, r) {
    const ids = Object.keys(e.statuses);
    if (!ids.length) return;
    let i = 0;
    for (const id of ids) {
      const def = STATUSES[id];
      if (!def) continue;
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = def.colour;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const off = this.torchPhase * (id === 'freeze' ? 0 : 2) + i * 1.4;
      ctx.arc(e.x, e.y, r + 5 + i * 3, off, off + 1.5);
      ctx.stroke();
      ctx.restore();
      i++;
    }
  },

  drawAllies(ctx) {
    for (const a of G.allies) {
      if (a.dead) continue;
      const bob = Math.sin(a.bob * 2) * 4;
      ctx.save();
      ctx.translate(a.x, a.y + bob);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
      g.addColorStop(0, withAlpha(PAL.gold, 0.55));
      g.addColorStop(1, withAlpha(PAL.gold, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },

  drawPlayer(ctx) {
    const p = G.player;
    if (!p || p.dead) return;

    const r = p.radius;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.shield > 0) {
      const pulse = 0.6 + Math.sin(this.torchPhase * 4) * 0.15;
      ctx.strokeStyle = withAlpha(PAL.frost, 0.55 * pulse);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = withAlpha(PAL.frost, 0.09);
      ctx.fill();
    }

    if (p.bladestorm > 0) {
      ctx.save();
      ctx.rotate(this.torchPhase * 14);
      ctx.strokeStyle = withAlpha(PAL.frost, 0.6);
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, ABILITIES.bladestorm.radius * 0.8, i * 2.1, i * 2.1 + 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(p.aimAngle);

    if (p.swingTimer > 0 && p.weapon && (p.weapon.style === 'arc' || p.weapon.style === 'thrust')) {
      const w = p.weapon;
      const t = 1 - p.swingTimer / Math.max(0.01, Math.min(0.28, p.attackCooldown * 0.85));
      const reach = w.reach * p.reachMult;
      ctx.save();
      if (w.style === 'arc') {
        const half = w.arc / 2;
        const ease = t < 0.35 ? Ease.outQuad(t / 0.35) * 0.72
                              : 0.72 + Ease.outQuad((t - 0.35) / 0.65) * 0.28;
        const dir = p.swingDir > 0 ? 1 : -1;
        const swing = lerp(-half * dir, half * dir, ease);
        const hz = reach * 0.92;

        for (let k = 4; k >= 1; k--) {
          const back = swing - dir * k * 0.13;
          if ((back - -half * dir) * dir < 0) continue;
          ctx.globalAlpha = (1 - t) * 0.13 * (1 - k / 5.5);
          ctx.strokeStyle = PAL.bone;
          ctx.lineWidth = 7 - k;
          ctx.beginPath();
          ctx.arc(0, 0, hz, back - 0.05 * dir, back + 0.05 * dir);
          ctx.stroke();
        }

        ctx.globalAlpha = clamp01(1 - t * 0.55);
        ctx.rotate(swing);

        ctx.strokeStyle = '#5a4630';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r * 0.5, 0);
        ctx.lineTo(hz * 0.86, 0);
        ctx.stroke();

        ctx.fillStyle = '#b9b3a4';
        ctx.strokeStyle = '#2a2419';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hz * 0.8, -6.5);
        ctx.lineTo(hz * 1.16, -1.6);
        ctx.lineTo(hz * 1.16, 1.6);
        ctx.lineTo(hz * 0.8, 6.5);
        ctx.lineTo(hz * 0.72, 2.2);
        ctx.lineTo(hz * 0.72, -2.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = withAlpha('#fff4d8', 0.75 * (1 - t));
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(hz * 0.82, -5.6);
        ctx.lineTo(hz * 1.13, -1.4);
        ctx.stroke();
      } else {
        ctx.globalAlpha = (1 - t) * 0.55;
        const ext = reach * Ease.outQuad(t);
        ctx.strokeStyle = '#5a4630';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(r * 0.5, 0);
        ctx.lineTo(ext * 0.9, 0);
        ctx.stroke();
        ctx.fillStyle = '#c3bcab';
        ctx.beginPath();
        ctx.moveTo(ext * 0.86, -4);
        ctx.lineTo(ext + 6, 0);
        ctx.lineTo(ext * 0.86, 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    const flashMix = p.flash > 0 ? p.flash * 0.9 : 0;
    const bodyCol = p.iframes > 0 && Math.floor(this.torchPhase * 30) % 2 === 0
      ? withAlpha(PAL.bone, 0.45)
      : (flashMix ? mixHex(PAL.bone, '#ffffff', flashMix) : PAL.bone);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = p.bloodrite > 0 ? PAL.blood : PAL.frost;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(-r * 0.62, r * 0.82);
    ctx.lineTo(-r * 0.2, 0);
    ctx.lineTo(-r * 0.62, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (p.weapon) {
      ctx.fillStyle = p.weapon.style === 'ranged' || p.weapon.style === 'beam' ? PAL.frost : PAL.gold;
      ctx.fillRect(r * 0.5, -2, 9, 4);
    }

    const flick = 0.85 + noise1(this.torchPhase * 7) * 0.45;
    const fl = 1 + p.flare * 1.4;
    const hx = -3, hy = -12;
    ctx.strokeStyle = '#4a3524';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 3, hy + 9);
    ctx.lineTo(hx + 1, hy);
    ctx.stroke();

    if (!p.torchOut) {
      const fg = ctx.createRadialGradient(hx + 1, hy - 2, 0.5, hx + 1, hy - 2, 14 * flick * fl);
      fg.addColorStop(0, withAlpha('#fff3d0', 0.95));
      fg.addColorStop(0.35, withAlpha(PAL.gold, 0.75));
      fg.addColorStop(1, withAlpha(PAL.ember, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(hx + 1, hy - 2, 14 * flick * fl, 0, TAU);
      ctx.fill();
      ctx.fillStyle = withAlpha('#fff8e4', 0.9);
      ctx.beginPath();
      ctx.ellipse(hx + 1, hy - 3, 2.2 * flick, 4.2 * flick * fl, 0, 0, TAU);
      ctx.fill();
    }

    ctx.restore();

    if (p.weapon && (p.weapon.style === 'ranged' || p.weapon.style === 'beam')) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = PAL.frost;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 9]);
      ctx.beginPath();
      ctx.moveTo(Math.cos(p.aimAngle) * (r + 6), Math.sin(p.aimAngle) * (r + 6));
      ctx.lineTo(Math.cos(p.aimAngle) * 200, Math.sin(p.aimAngle) * 200);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    this.statusRing(ctx, p, r);
    this.vitalArcs(ctx, p);
  },

  vitalArcs(ctx, p) {
    const r = p.radius + 15;
    const hp = clamp01(p.hp / p.maxHp());
    const em = p.emberFrac();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.lineCap = 'round';

    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();

    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = hp > 0.35 ? PAL.blood
      : mixHex(PAL.blood, '#ffffff', 0.4 + Math.sin(this.torchPhase * 7) * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, r, PI + 0.09, PI + 0.09 + (PI - 0.18) * hp);
    ctx.stroke();

    ctx.strokeStyle = p.torchOut ? '#4a5560' : (em < 0.2
      ? mixHex(PAL.ember, PAL.blood, 0.5 + Math.sin(this.torchPhase * 6) * 0.4)
      : PAL.ember);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.09, 0.09 + (PI - 0.18) * em);
    ctx.stroke();

    if (p.shield > 0) {
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = PAL.frost;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, TAU * clamp01(p.shield / Math.max(1, p.shieldMax)));
      ctx.stroke();
    }

    if (p.charging && p.charge > 0.06) {
      const t = clamp01(p.charge / CFG.CHARGE_TIME);
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = t >= 1 ? PAL.gold : withAlpha(PAL.bone, 0.5);
      ctx.lineWidth = t >= 1 ? 3.2 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, -PI / 2, -PI / 2 + TAU * t);
      ctx.stroke();
    }

    ctx.restore();

    if (p.stats.dashCharges > 1 || p.dashStock < p.stats.dashCharges) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < p.stats.dashCharges; i++) {
        const off = (i - (p.stats.dashCharges - 1) / 2) * 7;
        ctx.fillStyle = i < p.dashStock ? PAL.frost : 'rgba(120,130,140,0.35)';
        ctx.beginPath();
        ctx.arc(p.x + off, p.y + p.radius + 24, 2.1, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  },

  drawProjectiles(ctx) {
    for (const p of G.projectiles) {
      const s = p.style;
      ctx.save();
      ctx.translate(p.x, p.y);

      const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, s.size * 3);
      g.addColorStop(0, withAlpha(s.colour, 0.55 * s.glow));
      g.addColorStop(1, withAlpha(s.colour, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s.size * 3, 0, TAU);
      ctx.fill();

      ctx.rotate(s.shape === 'orb' ? 0 : p.angle);
      ctx.fillStyle = s.colour;

      switch (s.shape) {
        case 'shaft':
          ctx.fillRect(-s.len * 0.6, -s.size * 0.28, s.len, s.size * 0.56);
          ctx.fillStyle = withAlpha('#ffffff', 0.8);
          ctx.fillRect(s.len * 0.28, -s.size * 0.28, s.len * 0.12, s.size * 0.56);
          break;
        case 'shard':
          ctx.beginPath();
          ctx.moveTo(s.len * 0.5, 0);
          ctx.lineTo(0, -s.size * 0.5);
          ctx.lineTo(-s.len * 0.4, 0);
          ctx.lineTo(0, s.size * 0.5);
          ctx.closePath();
          ctx.fill();
          break;
        case 'chunk':
          ctx.save();
          ctx.rotate(p.rot);
          ctx.fillRect(-s.size * 0.5, -s.size * 0.35, s.size, s.size * 0.7);
          ctx.restore();
          break;
        default:
          ctx.beginPath();
          ctx.arc(0, 0, s.size, 0, TAU);
          ctx.fill();
          ctx.fillStyle = withAlpha('#ffffff', 0.7);
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.42, 0, TAU);
          ctx.fill();
      }
      ctx.restore();
    }
  },

  drawThrown(ctx) {
    for (const t of G.thrown) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);
      ctx.fillStyle = t.colour;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = t.colour;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(t.tx, t.ty, 22, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawBeams(ctx) {
    for (const b of G.beams) {
      const t = b.life / b.maxLife;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = t;
      ctx.strokeStyle = b.colour;
      ctx.lineCap = 'round';

      if (b.jagged) {
        const segs = 8;
        ctx.lineWidth = b.width * t;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        for (let i = 1; i < segs; i++) {
          const f = i / segs;
          ctx.lineTo(
            lerp(b.x1, b.x2, f) + fxRand.gauss(0, 7),
            lerp(b.y1, b.y2, f) + fxRand.gauss(0, 7)
          );
        }
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      } else {
        ctx.lineWidth = b.width * t * 2.4;
        ctx.globalAlpha = t * 0.3;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.lineWidth = b.width * t;
        ctx.globalAlpha = t;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  drawParticles(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of ParticlePool.active) {
      const a = p.alpha;
      if (a <= 0.01) continue;
      const size = p.currentSize;
      if (size <= 0.15) continue;

      ctx.globalAlpha = a * (0.4 + p.glow * 0.6);
      ctx.fillStyle = p.currentColour;

      switch (p.shape) {
        case 'ring':
          ctx.strokeStyle = p.currentColour;
          ctx.lineWidth = Math.max(1, 3 * a);
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, TAU);
          ctx.stroke();
          break;
        case 'spark':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-size * 1.8, -size * 0.28, size * 3.2, size * 0.56);
          ctx.restore();
          break;
        case 'shard':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(size, 0);
          ctx.lineTo(0, -size * 0.6);
          ctx.lineTo(-size, 0);
          ctx.lineTo(0, size * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          break;
        case 'smoke':
          ctx.globalAlpha = a * 0.2;
          ctx.globalCompositeOperation = 'source-over';
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, TAU);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          break;
        default:
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, TAU);
          ctx.fill();
      }
    }
    ctx.restore();
  },

  drawFloats(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of Floats.list) {
      const a = f.alpha;
      if (a <= 0.01) continue;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.scale, f.scale);
      ctx.globalAlpha = a;
      ctx.font = `${f.weight} ${f.size}px ui-serif, Georgia, 'Times New Roman', serif`;
      if (f.outline) {
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(4,7,10,0.88)';
        ctx.strokeText(f.text, 0, 0);
      }
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  },

  drawTelegraphs(ctx) {
    for (const s of G.shockwaves) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.restore();
    }
  },

  layLight(ctx, d) {
    const lc = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const scale = 1 / CFG.LIGHT_RES;

    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = '#000';
    lc.fillRect(0, 0, lw, lh);

    lc.save();
    lc.scale(scale, scale);
    lc.translate(this.w / 2, this.h / 2);
    lc.scale(Camera.zoom, Camera.zoom);
    lc.translate(-Camera.renderX, -Camera.renderY);
    lc.globalCompositeOperation = 'lighter';

    let lightBudget = 26;
    const addLight = (x, y, radius, strength, colour) => {
      if (lightBudget <= 0) return;
      if (x + radius < view.left || x - radius > view.right ||
          y + radius < view.top || y - radius > view.bottom) return;
      lightBudget--;
      const g = lc.createRadialGradient(x, y, 1, x, y, radius);
      g.addColorStop(0, withAlpha(colour, strength));
      g.addColorStop(0.3, withAlpha(colour, strength * 0.72));
      g.addColorStop(0.66, withAlpha(colour, strength * 0.3));
      g.addColorStop(1, withAlpha(colour, 0));
      lc.fillStyle = g;
      lc.beginPath();
      lc.arc(x, y, radius, 0, TAU);
      lc.fill();
    };

    const view = this.viewBounds();
    const S = CFG.TILE;
    if (!this.visCanvas || this.visCanvas.width !== d.w || this.visCanvas.height !== d.h) {
      this.visCanvas = document.createElement('canvas');
      this.visCanvas.width = d.w;
      this.visCanvas.height = d.h;
      this.visCtx = this.visCanvas.getContext('2d');
      this.visImg = this.visCtx.createImageData(d.w, d.h);
      const seed = this.visImg.data;
      for (let i = 0, n = d.w * d.h; i < n; i++) {
        seed[i * 4] = 74; seed[i * 4 + 1] = 62; seed[i * 4 + 2] = 48;
      }
    }
    const vpx = this.visImg.data;
    for (let i = 0, n = d.w * d.h; i < n; i++) {
      if (!d.explored[i]) { vpx[i * 4 + 3] = 0; continue; }
      const vis = d.visible[i];
      vpx[i * 4 + 3] = vis > 0 ? 22 + (vis / 255) * 168 : 15;
    }
    this.visCtx.putImageData(this.visImg, 0, 0);
    lc.imageSmoothingEnabled = true;
    lc.drawImage(this.visCanvas, 0, 0, d.w * S, d.h * S);

    const p = G.player;
    if (p && !p.dead) {
      const flick = 1 + noise1(this.torchPhase * 4) * 0.1;
      const rad = p.torchRadius() * flick;
      const frac = p.emberFrac();
      addLight(p.x, p.y, rad, 0.68 + frac * 0.4, frac > 0.35 ? '#ffc684' : '#cf7c40');
      addLight(p.x, p.y, rad * 0.3, 0.42 + frac * 0.3, '#ffe6b8');
    }

    for (let ty = Math.max(0, view.y0); ty <= Math.min(d.h - 1, view.y1); ty++) {
      for (let tx = Math.max(0, view.x0); tx <= Math.min(d.w - 1, view.x1); tx++) {
        if (d.get(tx, ty) !== T.BRAZIER) continue;
        if (!d.explored[d.idx(tx, ty)]) continue;
        const flick = 0.82 + noise1(this.torchPhase * 5 + tx * 3 + ty * 7) * 0.36;
        addLight(tx * S + S / 2, ty * S + S / 2, 150 * flick, 0.8, PAL.ember);
      }
    }

    for (const e of G.enemies) {
      if (e.dead || !e.def.glow) continue;
      if (!this.isLit(e.x, e.y)) continue;
      addLight(e.x, e.y, 60 + e.radius * 3.4 * e.def.glow, 0.5 * e.def.glow, e.def.accent);
    }
    for (const h of G.hazards) addLight(h.x, h.y, h.r * 2.1, 0.5 * h.alpha, h.colour);
    for (const pr of G.projectiles) addLight(pr.x, pr.y, 62, 0.42 * pr.style.glow, pr.style.colour);
    for (const a of G.allies) addLight(a.x, a.y, 80, 0.5, PAL.gold);
    for (const s of G.shockwaves) addLight(s.x, s.y, s.r + 40, 0.24, s.colour);
    for (const b of G.beams) {
      addLight(b.x1, b.y1, 90, 0.5, b.colour);
      addLight(b.x2, b.y2, 110, 0.6, b.colour);
    }

    if (d.stairsTile) {
      const st = d.stairsTile;
      addLight(st.tx * S + S / 2, st.ty * S + S / 2, 120, 0.5, PAL.frost);
    }

    lc.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.lightCanvas, 0, 0, this.w, this.h);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.085;
    if (this.canFilter) ctx.filter = 'blur(14px)';
    ctx.drawImage(this.lightCanvas, 0, 0, this.w, this.h);
    ctx.filter = 'none';
    ctx.restore();
  },

  edgeMarkers(ctx) {
    const p = G.player;
    if (!p || p.dead) return;
    const d = G.dungeon;
    const margin = 46;

    const mark = (wx, wy, colour, size = 8, alpha = 0.7) => {
      const s = Camera.worldToScreen(wx, wy, this.w, this.h);
      if (s.x > margin && s.x < this.w - margin && s.y > margin && s.y < this.h - margin) return;
      const cx = this.w / 2, cy = this.h / 2;
      const a = Math.atan2(s.y - cy, s.x - cx);
      const ex = clamp(cx + Math.cos(a) * (Math.min(cx, cy) - margin * 0.6), margin, this.w - margin);
      const ey = clamp(cy + Math.sin(a) * (Math.min(cx, cy) - margin * 0.6), margin, this.h - margin);

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.7, size * 0.62);
      ctx.lineTo(-size * 0.7, -size * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    if (d.stairsTile) {
      const clear = G.roomsCleared;
      const sx = d.stairsTile.tx * CFG.TILE + CFG.TILE / 2;
      const sy = d.stairsTile.ty * CFG.TILE + CFG.TILE / 2;
      const scr = Camera.worldToScreen(sx, sy, this.w, this.h);
      const onScreen = scr.x > margin && scr.x < this.w - margin &&
                       scr.y > margin && scr.y < this.h - margin;

      if (!onScreen) {
        const pulse = 0.72 + Math.sin(this.torchPhase * 3) * 0.28;
        const cx = this.w / 2, cy = this.h / 2;
        const a = Math.atan2(scr.y - cy, scr.x - cx);
        const rad = Math.min(cx, cy) - margin * 0.9;
        const ex = clamp(cx + Math.cos(a) * rad, margin, this.w - margin);
        const ey = clamp(cy + Math.sin(a) * rad, margin, this.h - margin);
        const tiles = Math.round(dist(p.x, p.y, sx, sy) / CFG.TILE);

        ctx.save();
        ctx.translate(ex, ey);

        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
        glow.addColorStop(0, withAlpha(PAL.frost, 0.35 * pulse));
        glow.addColorStop(1, withAlpha(PAL.frost, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(-30, -30, 60, 60);

        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = withAlpha('#eaf6ff', 0.95);
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-8, 9);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, -9);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();

        ctx.font = '600 10px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = clear ? 'STAIRS ' + tiles : 'DOWN ' + tiles;
        const lw = ctx.measureText(label).width;
        const ly = ey > this.h - margin * 1.6 ? -22 : 22;
        ctx.fillStyle = 'rgba(6,10,14,0.82)';
        ctx.fillRect(-lw / 2 - 5, ly - 8, lw + 10, 15);
        ctx.fillStyle = clear ? '#eaf6ff' : withAlpha('#eaf6ff', 0.72);
        ctx.fillText(label, 0, ly);
        ctx.restore();
      }
    }
    if (G.bossActive && !G.bossActive.dead) {
      mark(G.bossActive.x, G.bossActive.y, PAL.blood, 11);
    }
  },

  paintMinimap(d) {
    const ctx = this.miniCtx;
    const W = this.minimap.width;
    const H = this.minimap.height;
    ctx.clearRect(0, 0, W, H);

    const p = G.player;
    if (!p) return;

    const scale = G.mapOpen ? 5.2 : 2.0;
    const ptx = p.x / CFG.TILE;
    const pty = p.y / CFG.TILE;
    const halfW = W / (2 * scale);
    const halfH = H / (2 * scale);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(scale, scale);
    ctx.translate(-ptx, -pty);

    for (let ty = Math.max(0, Math.floor(pty - halfH)); ty <= Math.min(d.h - 1, Math.ceil(pty + halfH)); ty++) {
      for (let tx = Math.max(0, Math.floor(ptx - halfW)); tx <= Math.min(d.w - 1, Math.ceil(ptx + halfW)); tx++) {
        const i = d.idx(tx, ty);
        const ex = d.explored[i];
        if (!ex) continue;
        const t = d.tiles[i];
        if (t === T.VOID) continue;

        const lit = d.visible[i] > 0;
        let col;
        if (t === T.WALL || t === T.RUBBLE) col = lit ? 'rgba(120,132,146,0.72)' : 'rgba(60,70,82,0.42)';
        else if (t === T.STAIRS) col = PAL.frost;
        else if (t === T.ALTAR) col = PAL.gold;
        else if (t === T.CHEST) col = G.openedChests.has(`${tx},${ty}`) ? 'rgba(90,100,110,0.5)' : PAL.ember;
        else if (t === T.WATER) col = lit ? 'rgba(70,120,150,0.6)' : 'rgba(40,64,80,0.4)';
        else col = lit ? 'rgba(160,168,180,0.5)' : 'rgba(74,82,94,0.3)';

        ctx.fillStyle = col;
        ctx.fillRect(tx, ty, 1.05, 1.05);
      }
    }

    for (const e of G.enemies) {
      if (e.dead) continue;
      const tx = Math.floor(e.x / CFG.TILE), ty = Math.floor(e.y / CFG.TILE);
      if (d.visibilityAt(tx, ty) <= 0) continue;
      ctx.fillStyle = e.isBoss ? PAL.blood : 'rgba(226,69,60,0.9)';
      const s = e.isBoss ? 2.6 : 1.5;
      ctx.fillRect(e.x / CFG.TILE - s / 2, e.y / CFG.TILE - s / 2, s, s);
    }

    for (const pk of G.pickups) {
      if (pk.kind !== 'item') continue;
      ctx.fillStyle = pk.colour;
      ctx.fillRect(pk.x / CFG.TILE - 0.7, pk.y / CFG.TILE - 0.7, 1.4, 1.4);
    }

    ctx.fillStyle = PAL.bone;
    ctx.beginPath();
    ctx.arc(ptx, pty, 1.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PAL.frost;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(ptx, pty);
    ctx.lineTo(ptx + Math.cos(p.aimAngle) * 4, pty + Math.sin(p.aimAngle) * 4);
    ctx.stroke();

    ctx.restore();

    const grd = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(7,11,16,0.85)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  },
};

const LOG_MAX = 5;

function logLine(html, tone = 'normal') {
  const wrap = $('log');
  if (!wrap) return;

  const el = document.createElement('div');
  el.className = 'log-line';
  if (tone === 'warn') el.style.color = PAL.gold;
  if (tone === 'bad') el.style.color = PAL.blood;
  el.innerHTML = html;
  wrap.appendChild(el);

  while (wrap.children.length > LOG_MAX) wrap.removeChild(wrap.firstChild);

  setTimeout(() => {
    el.classList.add('fade');
    setTimeout(() => el.remove(), 520);
  }, 4200);
}

function clearLog() {
  const wrap = $('log');
  if (wrap) wrap.innerHTML = '';
}

let vitalsBuilt = false;
function cornerBars(p) {
  if (!vitalsBuilt) {
    $('vital-hp-glyph').innerHTML = iconSvg('drop', 13, PAL.blood);
    $('vital-torch-glyph').innerHTML = iconSvg('flame', 13, PAL.ember);
    vitalsBuilt = true;
  }

  const hp = clamp01(p.hp / p.maxHp());
  const hpFill = $('vital-hp-fill');
  hpFill.style.transform = `scaleX(${hp})`;
  hpFill.classList.toggle('low', hp < 0.3);
  $('vital-hp-num').textContent = `${Math.ceil(p.hp)}/${p.maxHp()}`;

  const em = p.emberFrac();
  const torchFill = $('vital-torch-fill');
  torchFill.style.transform = `scaleX(${em})`;
  torchFill.classList.toggle('low', !p.torchOut && em < 0.2);
  torchFill.style.background = p.torchOut ? '#4a5560' : '';
  $('vital-torch-num').textContent = p.torchOut ? 'out' : `${Math.round(p.ember)}/${Math.round(p.maxEmber())}`;
}

function loadSlain() {
  try {
    const raw = localStorage.getItem('ef-slain');
    if (raw) G.slain = JSON.parse(raw) || {};
  } catch (e) { G.slain = {}; }
}

function saveSlain() {
  try { localStorage.setItem('ef-slain', JSON.stringify(G.slain)); } catch (e) {}
}

function renderBestiary() {
  const wrap = $('bestiary-list');
  if (!wrap) return;
  const total = Object.keys(BESTIARY).length;
  const seen = Object.keys(BESTIARY).filter(k => G.slain[k]).length;
  $('bestiary-count').textContent = `${seen} of ${total} recorded`;

  let html = '';
  for (const tier of BESTIARY_TIERS) {
    const ids = Object.keys(BESTIARY).filter(k => BESTIARY[k].tier === tier);
    if (!ids.length) continue;
    const anySeen = ids.some(id => G.slain[id]);
    html += `<p class="bes-tier">${tier}${anySeen ? '' : ' <span>unrecorded</span>'}</p>`;
    for (const id of ids) {
      const def = ENEMIES[id];
      const n = G.slain[id] || 0;
      if (!n) {
        html += `<div class="bes-row unknown">
          <span class="bes-art">?</span>
          <div><b>Something</b><i>You have not killed one of these yet.</i></div>
        </div>`;
        continue;
      }
      html += `<div class="bes-row">
        <canvas class="bes-art" width="52" height="52" data-enemy="${id}"></canvas>
        <div><b>${def.name}</b><i>${BESTIARY[id].note}</i>
        <span class="bes-n">${n} killed</span></div>
      </div>`;
    }
  }
  wrap.innerHTML = html;

  for (const cv of wrap.querySelectorAll('canvas.bes-art')) {
    const id = cv.dataset.enemy;
    const def = ENEMIES[id];
    const art = CREATURES[id];
    if (!art) continue;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 52, 52);
    c.save();
    c.translate(26, 27);
    const stub = { bob: 1.1, age: 2.3, radius: def.radius, def, defId: id };
    c.fillStyle = def.colour;
    c.strokeStyle = def.accent;
    c.lineWidth = 2;
    art(c, Math.min(15, def.radius), stub, def.colour, def.accent);
    c.restore();
  }
}

function refreshHud() {
  const p = G.player;
  if (!p) return;
  refreshAbilityRack();
  cornerBars(p);
  updateVignette(p);
  refreshObjective();
  updatePrompt();
}

let vignetteKey = '';
let emberWarnAt = 0;
function updateVignette(p) {
  const ef = p.emberFrac();
  if (ef < 0.18 && !p.torchOut && G.elapsed - emberWarnAt > 9) {
    emberWarnAt = G.elapsed;
    Sound.play('error');
    Camera.addShake(1.2);
    logLine('The torch is guttering.', 'bad');
  }
  if (ef > 0.5) emberWarnAt = 0;

  const hp = clamp01(p.hp / p.maxHp());
  const band = hp > 0.6 ? 'ok' : hp > 0.3 ? 'hurt' : 'bad';
  if (band === vignetteKey) return;
  vignetteKey = band;
  const el = $('vignette');
  if (!el) return;
  if (band === 'ok') {
    el.style.background = 'radial-gradient(ellipse 120% 90% at 50% 50%, transparent 40%, rgba(4,7,10,0.55) 78%, rgba(4,7,10,0.9) 100%)';
  } else if (band === 'hurt') {
    el.style.background = 'radial-gradient(ellipse 105% 78% at 50% 50%, transparent 26%, rgba(28,6,6,0.5) 66%, rgba(6,2,2,0.94) 100%)';
  } else {
    el.style.background = 'radial-gradient(ellipse 88% 64% at 50% 50%, transparent 12%, rgba(48,6,6,0.6) 52%, rgba(8,1,1,0.97) 100%)';
  }
}

function setObjective(text, tone) {
  if (G.objective === text) return;
  G.objective = text;
  const el = $('objective');
  if (!el) return;
  el.textContent = text;
  el.className = 'objective' + (tone ? ' ' + tone : '');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function refreshObjective() {
  const d = G.dungeon;
  const p = G.player;
  if (!d || !p) return;

  if (G.ambush.active) return;

  if (G.bossActive && !G.bossActive.dead) {
    setObjective(`Kill ${G.bossActive.def.name}`, 'danger');
    return;
  }

  const bossRoom = d.rooms.find(r => r.type === 'boss');
  if (bossRoom && !G.bossDefeated) {
    setObjective(`Floor ${G.floor}/${CFG.MAX_FLOORS}. Something big is down here. Go find it.`);
    return;
  }

  if (p.torchOut) {
    setObjective('Torch is out. Get to a brazier before the cold finishes you.', 'danger');
    return;
  }
  if (p.emberFrac() < 0.25) {
    setObjective('Running low on embers. Find a fire.', 'warn');
    return;
  }
  if (p.bankedLevels > 0) {
    setObjective(`${p.bankedLevels} level${p.bankedLevels > 1 ? 's' : ''} to spend. Take it to a brazier.`, 'good');
    return;
  }

  const left = G.enemies.filter(e => !e.dead).length;
  if (d.stairsTile) {
    setObjective(left > 0
      ? `Floor ${G.floor}/${CFG.MAX_FLOORS}. Find the stairs. ${left} still moving out there.`
      : `Floor ${G.floor}/${CFG.MAX_FLOORS} is clear. Head for the stairs.`);
  } else {
    setObjective(`Floor ${G.floor} of ${CFG.MAX_FLOORS}.`);
  }
}

function updatePrompt() {
  const el = $('prompt');
  if (!el) return;
  const p = G.player, d = G.dungeon;
  if (!p || !d || p.dead || G.state !== 'playing') { el.classList.remove('on'); return; }

  const ptx = Math.floor(p.x / CFG.TILE), pty = Math.floor(p.y / CFG.TILE);
  let text = null;

  for (let oy = -1; oy <= 1 && !text; oy++) {
    for (let ox = -1; ox <= 1 && !text; ox++) {
      const t = d.get(ptx + ox, pty + oy);
      if (t === T.CHEST && !G.openedChests.has(`${ptx + ox},${pty + oy}`)) text = 'E &nbsp;open the chest';
      else if (t === T.ALTAR) {
        const room = d.roomAt(ptx + ox, pty + oy);
        if (room && !room.cleared) text = 'E &nbsp;use the shrine';
      } else if (t === T.STAIRS) text = 'E &nbsp;descend';
    }
  }

  if (!text && d.brazierNear(p.x, p.y, CFG.BRAZIER_REACH)) {
    text = p.bankedLevels > 0
      ? `E &nbsp;kindle &nbsp;(${p.bankedLevels} level${p.bankedLevels > 1 ? 's' : ''} to spend)`
      : 'refilling embers';
  }

  if (text) {
    el.innerHTML = text;
    el.classList.add('on');
  } else {
    el.classList.remove('on');
  }
}

const TUTORIAL = [
  { id: 'move',    keys: ['W', 'A', 'S', 'D'], text: 'Walk about.',
    done: () => G.did.moved > 420 },
  { id: 'swing',   keys: ['L click'], text: 'Swing at something.',
    done: () => G.did.swings >= 3 },
  { id: 'ember',   keys: [], text: 'The orange ring round you is your torch. It burns down as you walk.',
    wait: 4, ready: p => p.emberFrac() < 0.8 },
  { id: 'brazier', keys: ['E'], text: 'Stand in a brazier and kindle. Your embers come back.',
    ready: p => !!G.dungeon.brazierNear(p.x, p.y, 260),
    done: () => G.did.kindles > 0 },
  { id: 'dash',    keys: ['Space'], text: 'Dash. You cannot be hit while you move.',
    done: () => G.did.dashes > 0 },
  { id: 'guard',   keys: ['R hold'], text: 'Grey bar means guard. Hold, wait for gold, let go.',
    ready: () => G.enemies.some(e => e.guardMax > 0 && e.aggro),
    done: () => G.did.heavies > 0 },
  { id: 'flare',   keys: ['F hold'], text: 'Flare the torch to see a long way. It costs you embers.',
    ready: () => G.elapsed > 20,
    done: () => G.did.flares > 0 },
  { id: 'stairs',  keys: ['Tab', 'E'], text: 'Hold Tab for the map. Find the stairs and press E.',
    ready: () => !!G.dungeon.stairsTile },
];

let tutorIndex = 0;
let tutorShown = -1;
let tutorHold = 0;
let tutorDoneAt = -1;

function tutorialActive() {
  return G.floor === 1 && G.state === 'playing' && tutorIndex < TUTORIAL.length;
}

function updateTutorial(dt) {
  const el = $('tutor');
  if (!el) return;
  const p = G.player;

  if (!tutorialActive() || !p || p.dead) { el.classList.remove('on'); return; }

  const step = TUTORIAL[tutorIndex];

  if (step.ready && !step.ready(p)) { el.classList.remove('on'); return; }

  if (tutorShown !== tutorIndex) {
    tutorShown = tutorIndex;
    tutorHold = 0;
    tutorDoneAt = -1;
    el.classList.remove('done');
    el.innerHTML = `<span class="tutor-keys">${
      step.keys.map(k => `<kbd>${k}</kbd>`).join('')
    }</span><span class="tutor-text">${step.text}</span>`;
    Sound.play('ui');
  }
  el.classList.add('on');
  tutorHold += dt;

  if (tutorDoneAt >= 0) {
    if (tutorHold - tutorDoneAt > 1.5) { tutorIndex++; }
    return;
  }

  const finished = step.done ? step.done() : tutorHold > (step.wait || 5);
  if (finished) {
    tutorDoneAt = tutorHold;
    el.classList.add('done');
    Sound.play('ui');
  }
}

function toast(text, colour) {
  const wrap = $('pickup-toast');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.color = colour || PAL.bone;
  el.textContent = text;
  wrap.appendChild(el);
  while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
  setTimeout(() => {
    el.classList.add('fade');
    setTimeout(() => el.remove(), 440);
  }, 1500);
}

function buildAbilityRack() {
  const rack = $('abilityrack');
  const p = G.player;
  if (!rack || !p) return;
  rack.innerHTML = '';

  p.abilities.forEach((id, i) => {
    const def = ABILITIES[id];
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.ability = id;
    slot.dataset.slot = String(i);
    slot.title = `${def.name}: ${def.desc}`;
    slot.innerHTML = `
      <span class="key">${i + 1}</span>
      <span class="glyph">${iconSvg(def.glyph, 18)}</span>
      <div class="cd"></div>
      <div class="cdtext"></div>
    `;
    rack.appendChild(slot);
  });
}

function refreshAbilityRack() {
  const rack = $('abilityrack');
  const p = G.player;
  if (!rack || !p) return;

  for (const slot of rack.children) {
    const id = slot.dataset.ability;
    const def = ABILITIES[id];
    if (!def) continue;
    const remaining = p.cooldowns[id] || 0;
    const total = p.abilityCooldown(id);
    const cd = slot.querySelector('.cd');
    const cdText = slot.querySelector('.cdtext');

    if (remaining > 0.05) {
      slot.classList.add('cooling');
      slot.classList.remove('ready');
      cd.style.transform = `scaleY(${clamp01(remaining / total)})`;
      cdText.textContent = remaining > 1 ? Math.ceil(remaining) : remaining.toFixed(1);
    } else {
      slot.classList.remove('cooling');
      const affordable = !def.cost || p.ember >= def.cost;
      slot.classList.toggle('ready', affordable);
      cd.style.transform = 'scaleY(0)';
      cdText.textContent = '';
    }
  }
}

function flashAbilitySlot(index) {
  const rack = $('abilityrack');
  if (!rack || !rack.children[index]) return;
  const slot = rack.children[index];
  slot.classList.add('fired');
  setTimeout(() => slot.classList.remove('fired'), 200);
}

function openOverlay(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add('on');
  $('reticule').classList.remove('on');
  document.body.style.cursor = 'default';
}

function closeOverlay(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('on');
  if (G.state === 'playing') {
    $('reticule').classList.add('on');
    document.body.style.cursor = 'none';
  }
}

function openInventory() {
  if (G.state !== 'playing') return;
  G.state = 'inventory';
  renderInventory();
  openOverlay('inventory');
  Sound.play('ui');
}

function closeInventory() {
  closeOverlay('inventory');
  if (G.state === 'inventory') G.state = 'playing';
}

function renderInventory() {
  const p = G.player;
  if (!p) return;

  const slots = [
    ['weapon', 'Weapon'],
    ['armour', 'Armour'],
    ['trinket1', 'Trinket'],
    ['trinket2', 'Trinket'],
  ];

  const equipWrap = $('equip-list');
  equipWrap.innerHTML = '';

  for (const [key, label] of slots) {
    const item = p.equip[key];
    const row = document.createElement('div');
    row.className = 'equip-row' + (item ? ' bd-' + item.rarity : ' slot-empty');
    if (item) {
      row.innerHTML = `
        <div class="equip-icon">${iconSvg(item.glyph, 20)}</div>
        <div class="equip-meta">
          <div class="n rar-${item.rarity}">${item.name}</div>
          <div class="s">${itemSubtitle(item)}</div>
          ${itemAffixText(item) ? `<div class="aff">${itemAffixText(item)}</div>` : ''}
        </div>
      `;
    } else {
      row.innerHTML = `
        <div class="equip-icon" style="opacity:.35">&middot;</div>
        <div class="equip-meta">
          <div class="n">${label} slot</div>
          <div class="s">Empty</div>
        </div>
      `;
    }
    equipWrap.appendChild(row);
  }

  const s = p.stats;
  const derived = [
    ['Max health', Math.round(s.maxHp)],
    ['Guard', Math.round(s.defence)],
    ['Power', Math.round(s.power)],
    ['Crit chance', Math.round(s.critChance * 100) + '%'],
    ['Crit damage', Math.round(s.critMult * 100) + '%'],
    ['Move speed', round(s.speed, 2).toFixed(2) + '×'],
    ['Attack speed', '+' + Math.round(s.attackSpeed * 100) + '%'],
    ['Damage bonus', '+' + Math.round(s.damage * 100) + '%'],
    ['Cooldowns', '-' + Math.round(s.cooldown * 100) + '%'],
    ['Regen', round(s.regen, 1) + '/s'],
    ['Lifesteal', Math.round(s.lifesteal * 100) + '%'],
    ['Thorns', Math.round(s.thorns)],
  ];
  const dWrap = $('derived');
  dWrap.innerHTML = derived.map(([k, v]) => `
    <div style="display:flex; justify-content:space-between; font-size:11.5px;">
      <span style="color:var(--bone-dim);">${k}</span>
      <span style="font-family:var(--mono); font-weight:600;">${v}</span>
    </div>
  `).join('');

  const list = $('pack-list');
  list.innerHTML = '';

  if (!p.pack.length) {
    list.innerHTML = '<div class="empty-note">Empty. Something will turn up.</div>';
    return;
  }

  const sorted = p.pack.slice().sort((a, b) => {
    const order = { weapon: 0, armour: 1, trinket: 2, consumable: 3 };
    if (order[a.kind] !== order[b.kind]) return order[a.kind] - order[b.kind];
    return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
  });

  for (const item of sorted) {
    const el = document.createElement('div');
    el.className = 'pack-item bd-' + item.rarity;

    let hint = '';
    if (item.kind === 'weapon' || item.kind === 'armour') {
      const current = item.kind === 'weapon' ? p.equip.weapon : p.equip.armour;
      const delta = itemScore(item) - itemScore(current);
      if (delta > 0) hint = `<span style="color:var(--venom); font-size:10px; font-weight:700;">▲ ${delta}</span>`;
      else if (delta < 0) hint = `<span style="color:var(--bone-dim); font-size:10px; font-weight:700;">▼ ${-delta}</span>`;
    }

    el.innerHTML = `
      <div class="equip-icon" style="width:34px;height:34px;">${iconSvg(item.glyph, 18)}</div>
      <div class="equip-meta">
        <div class="n rar-${item.rarity}">${item.name}</div>
        <div class="s">${itemSubtitle(item)}</div>
        ${itemAffixText(item) ? `<div class="aff">${itemAffixText(item)}</div>` : ''}
      </div>
      ${hint}
      <span class="use">${item.kind === 'consumable' ? 'Use' : 'Equip'}</span>
    `;

    el.addEventListener('click', () => {
      if (item.kind === 'consumable') useConsumable(item);
      else equipItem(item);
      renderInventory();
    });

    list.appendChild(el);
  }
}

function showLevelUpChoice() {
  const p = G.player;
  if (!p) return;

  G.state = 'levelup';
  $('lu-eyebrow').textContent = `At the fire, level ${p.level}`;
  $('lu-title').textContent = 'Choose your gift';
  $('lu-sub').textContent = p.bankedLevels > 1
    ? `Take one, lose the rest. ${p.bankedLevels - 1} more after this.`
    : 'Take one, lose the rest.';

  const options = G.rng.sample(GIFTS, 3);
  const wrap = $('lu-choices');
  wrap.innerHTML = '';

  for (const gift of options) {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.type = 'button';
    btn.innerHTML = `
      <span class="cg">${iconSvg(gift.glyph, 26)}</span>
      <div class="cn">${gift.name}</div>
      <div class="cd">${gift.desc}</div>
    `;
    btn.addEventListener('click', () => {
      gift.apply(p);
      p.recalcStats();
      p.hp = Math.min(p.hp, p.maxHp());
      Sound.play('levelup');
      logLine(`Took <b>${gift.name}</b>.`);
      p.bankedLevels--;
      closeOverlay('levelup');
      refreshHud();
      if (p.bankedLevels > 0) setTimeout(showLevelUpChoice, 240);
      else G.state = 'playing';
    });
    wrap.appendChild(btn);
  }

  openOverlay('levelup');
}

function showShrine(room) {
  const p = G.player;
  if (!p) return;

  G.state = 'levelup';
  $('lu-eyebrow').textContent = 'Shrine';
  $('lu-title').textContent = 'Something here wants to trade';
  $('lu-sub').textContent = `${Math.floor(p.ember)} embers in the torch. Spending them costs you light.`;

  const options = G.rng.sample(BOONS, 3);
  const wrap = $('lu-choices');
  wrap.innerHTML = '';

  const close = () => {
    closeOverlay('levelup');
    G.state = 'playing';
    refreshHud();
  };

  for (const boon of options) {
    const cost = Math.round(boon.cost * (1 + G.floor * 0.11));
    const affordable = p.ember >= cost;
    const btn = document.createElement('button');
    btn.className = 'choice' + (affordable ? '' : ' locked');
    btn.type = 'button';
    btn.innerHTML = `
      <span class="cg">${iconSvg(boon.glyph, 26)}</span>
      <div class="cn">${boon.name}</div>
      <div class="cd">${boon.desc}</div>
      <div class="cost">${cost} embers</div>
    `;
    if (affordable) {
      btn.addEventListener('click', () => {
        p.ember -= cost;
        boon.apply(p);
        p.recalcStats();
        Sound.play('shrine');
        logLine(`The shrine gives: <b>${boon.name}</b>.`);
        room.cleared = true;
        G.dungeon.set(Math.floor(room.cx), Math.floor(room.cy), T.FLOOR);
        close();
      });
    }
    wrap.appendChild(btn);
  }

  const leave = document.createElement('button');
  leave.className = 'choice';
  leave.type = 'button';
  leave.innerHTML = `
    <span class="cg">${iconSvg('door', 26)}</span>
    <div class="cn">Walk away</div>
    <div class="cd">Keep your embers. It\'ll still be here later.</div>
  `;
  leave.addEventListener('click', close);
  wrap.appendChild(leave);

  openOverlay('levelup');
}

function showGameOver(won) {
  G.state = 'gameover';
  Sound.stopDrone();
  saveSlain();

  $('go-title').textContent = won ? 'The fire holds' : 'You fell';
  $('go-title').className = won ? 'victory-title' : 'death-title';
  $('go-sub').textContent = won
    ? G.rng.pick(VICTORY_LINES)
    : G.rng.pick(DEATH_LINES);
  $('btn-retry').textContent = won ? 'Descend again' : 'Try again';

  const cells = [
    ['Floor', G.floor],
    ['Level', G.player ? G.player.level : 1],
    ['Kills', G.stats.kills],
    ['Embers', G.stats.embers],
    ['Damage dealt', Math.round(G.stats.damage)],
    ['Time', fmtTime(G.stats.time)],
  ];

  $('go-summary').innerHTML = cells.map(([k, v]) => `
    <div class="summary-cell">
      <div class="k">${k}</div>
      <div class="v">${v}</div>
    </div>
  `).join('');

  openOverlay('gameover');
}

function showTransition(floorNum, onDone) {
  const el = $('transition');
  const theme = floorTheme(floorNum);
  $('tnum').textContent = floorNum;
  $('tname').textContent = theme.name;

  const rule = $('trule');
  if (theme.rule) {
    rule.textContent = theme.rule.text;
    rule.classList.add('on');
  } else {
    rule.textContent = '';
    rule.classList.remove('on');
  }
  el.classList.add('on');

  setTimeout(() => {
    el.classList.remove('on');
    if (onDone) onDone();
  }, theme.rule ? 2100 : 1250);
}

function togglePause() {
  if (G.state === 'playing') {
    G.state = 'paused';
    const th = G.dungeon && G.dungeon.theme;
    $('pause-sub').textContent = th
      ? (th.rule ? th.rule.text : th.blurb)
      : 'The dungeon waits.';
    openOverlay('pause');
    Sound.play('ui');
  } else if (G.state === 'paused') {
    closeOverlay('pause');
    G.state = 'playing';
  }
}

const G = {
  state: 'menu',
  seed: 0,
  rng: null,
  floor: 1,
  dungeon: null,
  flow: null,
  player: null,

  enemies: [],
  projectiles: [],
  pickups: [],
  hazards: [],
  thrown: [],
  beams: [],
  shockwaves: [],
  allies: [],

  embers: 0,
  elapsed: 0,
  roomsCleared: false,
  bossActive: null,
  bossDefeated: false,
  openedChests: new Set(),
  usedShrines: new Set(),
  whisperTimer: 22,

  stats: { kills: 0, damage: 0, taken: 0, embers: 0, time: 0, floors: 0 },

  keys: {},
  mouse: { x: 0, y: 0, wx: 0, wy: 0, down: false },
  touch: { active: false, dx: 0, dy: 0, id: null },
  mapOpen: false,
  ambush: { active: false, room: null, wave: 0, waves: 0, gap: 0, doors: [] },
  objective: '',
  drips: [],
  dripTimer: 1,
  rumbleTimer: 18,
  rules: null,
  taught: new Set(),
  did: { moved: 0, swings: 0, dashes: 0, flares: 0, heavies: 0, kindles: 0, kills: 0 },
  slain: {},
  streak: 0,
  streakTimer: 0,
};

const Input = {
  init() {
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => {
      G.keys = {};
      G.mouse.down = false;
      G.mapOpen = false;
      $('mapview').classList.remove('on');
      if (G.player) {
        G.player.charging = false;
        G.player.charge = 0;
        G.player.setFlare(false);
      }
    });

    const stage = $('stage');
    stage.addEventListener('mousemove', e => this.onMove(e.clientX, e.clientY));
    stage.addEventListener('mousedown', e => {
      Sound.resume();
      if (e.button === 0) {
        G.mouse.down = true;
        if (G.state === 'playing' && G.player) G.player.queueAttack();
      }
      if (e.button === 2 && G.state === 'playing' && G.player) G.player.startCharge();
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) G.mouse.down = false;
      if (e.button === 2 && G.player) G.player.releaseCharge();
    });
    stage.addEventListener('contextmenu', e => e.preventDefault());

    stage.addEventListener('touchstart', e => this.onTouch(e), { passive: false });
    stage.addEventListener('touchmove', e => this.onTouch(e), { passive: false });
    stage.addEventListener('touchend', e => this.onTouchEnd(e), { passive: false });

    $('abilityrack').addEventListener('click', e => {
      const slot = e.target.closest('.slot');
      if (!slot) return;
      G.player && G.player.useAbility(parseInt(slot.dataset.slot, 10));
    });
  },

  onKey(e, down) {
    const k = e.key.toLowerCase();
    G.keys[k] = down;

    if (!down) {
      if ((k === 'f' || k === 'shift') && G.player) G.player.setFlare(false);
      if (k === 'tab' && G.mapOpen) {
        G.mapOpen = false;
        $('mapview').classList.remove('on');
        e.preventDefault();
      }
      return;
    }

    switch (k) {
      case 'escape':
        if (G.state === 'inventory') closeInventory();
        else if (G.state === 'playing' || G.state === 'paused') togglePause();
        e.preventDefault();
        break;
      case 'i':
        if (G.state === 'playing') openInventory();
        else if (G.state === 'inventory') closeInventory();
        e.preventDefault();
        break;
      case 'tab':
        if (G.state === 'playing') {
          G.mapOpen = true;
          $('mapview').classList.add('on');
        }
        e.preventDefault();
        break;
      case ' ':
        if (G.state === 'playing') G.player && G.player.queueDash();
        e.preventDefault();
        break;
      case 'e':
        if (G.state === 'playing') tryInteract();
        break;
      case 'q':
        if (G.state === 'playing') {
          const potion = firstPotion();
          if (potion) useConsumable(potion);
          else { Floats.note(G.player.x, G.player.y, 'No draughts left', PAL.boneDim); Sound.play('error'); }
        }
        break;
      case '1': case '2': case '3': case '4':
        if (G.state === 'playing') G.player && G.player.useAbility(parseInt(k, 10) - 1);
        break;
      case 'f':
        if (G.state === 'playing' && G.player) G.player.setFlare(true);
        break;
      case 'shift':
        if (G.state === 'playing' && G.player) G.player.setFlare(true);
        break;
      case 'm':
        Sound.muted = !Sound.muted;
        logLine(Sound.muted ? 'Sound off.' : 'Sound on.');
        break;
    }

    Sound.resume();
  },

  onMove(cx, cy) {
    G.mouse.x = cx;
    G.mouse.y = cy;
    const ret = $('reticule');
    ret.style.left = cx + 'px';
    ret.style.top = cy + 'px';
  },

  onTouch(e) {
    e.preventDefault();
    const half = window.innerWidth / 2;
    for (const t of e.changedTouches) {
      if (t.clientX < half) {
        if (G.touch.id === null) {
          G.touch.id = t.identifier;
          G.touch.originX = t.clientX;
          G.touch.originY = t.clientY;
        }
        if (t.identifier === G.touch.id) {
          const dx = t.clientX - G.touch.originX;
          const dy = t.clientY - G.touch.originY;
          const m = Math.hypot(dx, dy);
          const max = 56;
          G.touch.active = true;
          G.touch.dx = m > max ? dx / m : dx / max;
          G.touch.dy = m > max ? dy / m : dy / max;
          const nub = $('nub');
          if (nub) {
            nub.style.transform = `translate(${clamp(dx, -max, max)}px, ${clamp(dy, -max, max)}px)`;
          }
        }
      } else {
        this.onMove(t.clientX, t.clientY);
        G.mouse.down = true;
      }
    }
    Sound.resume();
  },

  onTouchEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === G.touch.id) {
        G.touch.id = null;
        G.touch.active = false;
        G.touch.dx = G.touch.dy = 0;
        const nub = $('nub');
        if (nub) nub.style.transform = 'translate(0,0)';
      } else if (t.clientX >= window.innerWidth / 2) {
        G.mouse.down = false;
      }
    }
  },

  apply(p) {
    if (!p || p.dead) return;

    let mx = 0, my = 0;
    if (G.keys['w'] || G.keys['arrowup'])    my -= 1;
    if (G.keys['s'] || G.keys['arrowdown'])  my += 1;
    if (G.keys['a'] || G.keys['arrowleft'])  mx -= 1;
    if (G.keys['d'] || G.keys['arrowright']) mx += 1;

    if (G.touch.active) { mx += G.touch.dx; my += G.touch.dy; }

    p.moveX = clamp(mx, -1, 1);
    p.moveY = clamp(my, -1, 1);

    const world = Camera.screenToWorld(G.mouse.x, G.mouse.y, Renderer.w, Renderer.h);
    G.mouse.wx = world.x;
    G.mouse.wy = world.y;
    p.aimAngle = angleTo(p.x, p.y, world.x, world.y);

    if (G.mouse.down) p.tryAttack();
  },
};

function tryInteract() {
  const p = G.player;
  const d = G.dungeon;
  if (!p || !d) return;

  const ptx = Math.floor(p.x / CFG.TILE);
  const pty = Math.floor(p.y / CFG.TILE);

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const tx = ptx + ox, ty = pty + oy;
      const t = d.get(tx, ty);

      if (t === T.CHEST) {
        const key = `${tx},${ty}`;
        if (G.openedChests.has(key)) continue;
        G.openedChests.add(key);
        openChest(tx, ty);
        return;
      }

      if (t === T.ALTAR) {
        const room = d.roomAt(tx, ty);
        if (room && !room.cleared) { showShrine(room); return; }
      }

      if (t === T.STAIRS) {
        descend();
        return;
      }
    }
  }

  const fire = d.brazierNear(p.x, p.y, CFG.BRAZIER_REACH);
  if (fire) {
    G.did.kindles++;
    if (p.bankedLevels > 0) { showLevelUpChoice(); return; }
    Floats.note(p.x, p.y, 'no levels to spend', PAL.boneDim);
    return;
  }

  Floats.note(p.x, p.y, 'nothing here', PAL.boneDim);
}

function openChest(tx, ty) {
  const wx = tx * CFG.TILE + CFG.TILE / 2;
  const wy = ty * CFG.TILE + CFG.TILE / 2;
  const room = G.dungeon.roomAt(tx, ty);
  const isVault = room && room.type === 'vault';
  const luck = G.player.stats.luck;

  Sound.at('unlock', wx);
  fxBurst(wx, wy, { count: 26, speed: 180, colour: PAL.gold, life: 0.7, size: 4, gravity: 160 });
  emit({ x: wx, y: wy, life: 0.5, size: 8, endSize: 90, colour: PAL.gold, shape: 'ring', fade: 'sharp', glow: 1.2 });

  const rolls = isVault ? 3 : 1;
  for (let i = 0; i < rolls; i++) {
    const item = isVault
      ? vaultLoot(G.rng, G.floor, luck)
      : randomEquipment(G.rng, G.floor, luck);
    G.pickups.push(new Pickup(wx + fxRand.gauss(0, 16), wy + fxRand.gauss(0, 16), 'item', item));
  }

  const coin = G.rng.int(6, 18) * (isVault ? 4 : 1);
  for (let i = 0; i < (isVault ? 8 : 3); i++) {
    G.pickups.push(new Pickup(wx + fxRand.gauss(0, 14), wy + fxRand.gauss(0, 14), 'embers', Math.ceil(coin / (isVault ? 8 : 3))));
  }

  logLine(isVault ? 'The vault opens.' : 'The chest opens.');
}

function startRun(seed, difficulty) {
  Camera.targetZoom = baseZoom;
  G.rules = DIFFICULTY[difficulty] || G.rules || DIFFICULTY.warden;
  G.seed = seed !== undefined ? seed : ((Math.random() * 0xFFFFFFFF) >>> 0);
  G.rng = new Rand(G.seed);
  G.floor = 1;
  G.embers = 0;
  G.mapOpen = false;
  G.elapsed = 0;
  G.bossDefeated = false;
  G.openedChests = new Set();
  G.usedShrines = new Set();
  G.stats = { kills: 0, damage: 0, taken: 0, embers: 0, time: 0, floors: 0 };
  G.did = { moved: 0, swings: 0, dashes: 0, flares: 0, heavies: 0, kindles: 0, kills: 0 };
  G.taught = new Set();
  G.streak = 0;
  G.streakTimer = 0;
  tutorIndex = 0;
  tutorShown = -1;
  tutorDoneAt = -1;

  G.player = new Player(0, 0);

  G.player.equip.weapon = makeWeapon('shortsword', 'common', 1, G.rng);
  G.player.equip.armour = makeArmour('rags', 'common', 1, G.rng);
  G.player.abilities = ['emberburst', 'ashstep'];
  G.player.recalcStats();
  G.player.hp = G.player.maxHp();
  G.player.ember = G.player.maxEmber();
  for (let i = 0; i < G.rules.potions; i++) addToPack(makeConsumable('minorpotion'));

  buildAbilityRack();
  clearLog();

  buildFloor(1);

  G.state = 'playing';
  $('hud').classList.add('on');
  $('reticule').classList.add('on');
  document.body.style.cursor = 'none';

  logLine('Torch is lit. It won\'t stay lit on its own.');
  setObjective(`Floor 1/${CFG.MAX_FLOORS}. Find the stairs.`);
  logLine(`<i>${G.dungeon.theme.blurb}</i>`);
}

function buildFloor(n) {
  G.floor = n;
  G.ambush = { active: false, room: null, wave: 0, waves: 0, gap: 0, doors: [] };

  const floorSeed = (G.seed ^ (n * 0x9E3779B9)) >>> 0;
  G.rng = new Rand(floorSeed);

  G.dungeon = new Dungeon(CFG.MAP_W, CFG.MAP_H, G.rng, n);
  Renderer.resetChunks();
  G.flow = new FlowField(G.dungeon);

  G.enemies = [];
  G.projectiles = [];
  G.pickups = [];
  G.hazards = [];
  G.thrown = [];
  G.beams = [];
  G.shockwaves = [];
  G.allies = [];
  G.bossActive = null;
  G.bossDefeated = false;
  G.roomsCleared = false;
  G.openedChests = new Set();

  ParticlePool.clear();
  Floats.clear();
  Decals.clear();
  HitStop.clear();

  populateFloor();

  const entry = G.dungeon.entry;
  const spot = entry ? G.dungeon.freeTileIn(entry, G.rng) : { tx: 4, ty: 4 };
  G.player.x = spot.tx * CFG.TILE + CFG.TILE / 2;
  G.player.y = spot.ty * CFG.TILE + CFG.TILE / 2;
  G.player.vx = G.player.vy = 0;
  G.player.knockVx = G.player.knockVy = 0;

  if (G.player.base.floorShield > 0) {
    G.player.shield = G.player.base.floorShield;
    G.player.shieldMax = G.player.shield;
  }

  Camera.snapTo(G.player.x, G.player.y);
  G.dungeon.computeFOV(G.player.x, G.player.y, G.player.fovTiles());
  G.flow.rebuild(G.player.x, G.player.y);

  Sound.startDrone(G.dungeon.theme.drone);
  refreshHud();
}

function populateFloor() {
  const d = G.dungeon;
  const rng = G.rng;
  const theme = d.theme;

  const isBossFloor = (G.floor % CFG.BOSS_EVERY === 0) || G.floor === CFG.MAX_FLOORS;
  if (isBossFloor) {
    const bossRoom = d.rooms.find(r => r.type === 'boss');
    if (bossRoom) {
      const idx = G.floor === CFG.MAX_FLOORS
        ? BOSS_ORDER.length - 1
        : clamp(Math.floor(G.floor / CFG.BOSS_EVERY) - 1, 0, BOSS_ORDER.length - 2);
      const bossId = BOSS_ORDER[idx];
      const c = bossRoom.centreWorld();
      const boss = new Enemy(c.x, c.y, bossId, true);

      const over = Math.max(0, G.floor - (idx + 1) * CFG.BOSS_EVERY);
      boss.hpMax = Math.round(boss.hpMax * (1 + over * 0.16));
      boss.hp = boss.hpMax;
      boss.damage *= 1 + over * 0.1;

      G.enemies.push(boss);
    }
  }

  const table = Object.entries(theme.spawns).map(([id, weight]) => ({ id, weight }));

  for (const room of d.rooms) {
    if (!room.spawnBudget) continue;
    for (let i = 0; i < room.spawnBudget; i++) {
      const pick = rng.weighted(table);
      let spot = d.freeTileIn(room, rng);
      if (pick.id === 'gloom') {
        for (let tries = 0; tries < 8; tries++) {
          const cx = spot.tx * CFG.TILE + CFG.TILE / 2;
          const cy = spot.ty * CFG.TILE + CFG.TILE / 2;
          if (!d.brazierNear(cx, cy, 170)) break;
          spot = d.freeTileIn(room, rng);
        }
      }
      const wx = spot.tx * CFG.TILE + CFG.TILE / 2;
      const wy = spot.ty * CFG.TILE + CFG.TILE / 2;
      const e = new Enemy(wx, wy, pick.id);
      e.spawnAnim = 0;
      G.enemies.push(e);
    }
  }

  for (const room of d.rooms) {
    if (room.type !== 'rest') continue;
    const c = room.centreWorld();
    G.pickups.push(new Pickup(c.x + 26, c.y, 'item', makeConsumable(rng.bool(0.5) ? 'potion' : 'manaflask')));
    G.pickups.push(new Pickup(c.x - 26, c.y, 'health', 40));
  }
}

function updateCave(dt) {
  const p = G.player, d = G.dungeon;
  if (!p || !d || p.dead) return;

  G.dripTimer -= dt;
  if (G.dripTimer <= 0) {
    G.dripTimer = fxRand.float(0.35, 1.5);
    const a = fxRand.angle();
    const r = fxRand.float(60, p.torchRadius() * 0.9);
    const dx = p.x + Math.cos(a) * r;
    const dy = p.y + Math.sin(a) * r;
    const tx = Math.floor(dx / CFG.TILE), ty = Math.floor(dy / CFG.TILE);

    if (!d.solidAt(tx, ty) && d.solidAt(tx, ty - 1) && d.hasLineOfSight(p.x, p.y, dx, dy)) {
      G.drips.push({
        x: tx * CFG.TILE + CFG.TILE * 0.5 + fxRand.gauss(0, 6),
        y: ty * CFG.TILE - 2,
        vy: 0,
        floorY: ty * CFG.TILE + CFG.TILE * 0.7,
      });
      if (fxRand.bool(0.45)) Sound.at('drip', dx);
    }
  }

  for (let i = G.drips.length - 1; i >= 0; i--) {
    const dr = G.drips[i];
    dr.vy += 620 * dt;
    dr.y += dr.vy * dt;
    if (dr.y < dr.floorY) continue;
    G.drips.splice(i, 1);
    for (let k = 0; k < 4; k++) {
      emit({
        x: dr.x, y: dr.floorY,
        vx: fxRand.gauss(0, 34), vy: -fxRand.float(20, 60),
        life: 0.34, size: 1.4, endSize: 0,
        colour: '#8fc4d8', shape: 'dot', gravity: 340, glow: 0.5,
      });
    }
    emit({ x: dr.x, y: dr.floorY, life: 0.34, size: 2, endSize: 15,
           colour: '#8fc4d8', shape: 'ring', fade: 'sharp', glow: 0.5 });
  }

  G.rumbleTimer -= dt;
  if (G.rumbleTimer <= 0) {
    G.rumbleTimer = fxRand.float(26, 62);
    Sound.play('rumble');
    Camera.addShake(1.6);
    for (let k = 0; k < 12; k++) {
      const a = fxRand.angle();
      const r = fxRand.float(40, 240);
      emit({
        x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r - 30,
        vx: fxRand.gauss(0, 6), vy: fxRand.float(30, 90),
        life: fxRand.float(0.8, 1.6), size: fxRand.float(0.8, 1.8), endSize: 0,
        colour: '#9a8f7c', shape: 'dot', gravity: 90, glow: 0.2,
      });
    }
  }
}

function updateAmbush(dt) {
  const p = G.player, d = G.dungeon;
  if (!p || !d || p.dead) return;

  const amb = G.ambush;
  if (amb.active) {
    if (G.enemies.filter(e => amb.room.containsLoose(
        Math.floor(e.x / CFG.TILE), Math.floor(e.y / CFG.TILE), 2)).length === 0) {
      amb.gap -= dt;
      if (amb.gap <= 0) {
        amb.wave++;
        if (amb.wave > amb.waves) { endAmbush(true); return; }
        spawnAmbushWave(amb);
        amb.gap = 1.4;
      }
    }
    return;
  }

  const room = d.roomAtWorld(p.x, p.y);
  if (!room || room.type !== 'ambush' || room.cleared) return;

  amb.active = true;
  amb.room = room;
  amb.wave = 1;
  amb.waves = 2 + Math.min(2, Math.floor(G.floor / 4));
  amb.gap = 1.4;
  amb.doors = d.doorsOf(room);
  for (const dr of amb.doors) d.set(dr.tx, dr.ty, T.WALL);

  Sound.play('bosswake');
  Camera.addShake(14);
  Flash.fire(PAL.blood, 0.28, 500);
  setObjective(`Ambushed. Wave 1 of ${amb.waves}. Kill them all.`, 'danger');
  logLine('The doors slam behind you.', 'bad');
  spawnAmbushWave(amb);
}

function spawnAmbushWave(amb) {
  const d = G.dungeon;
  const table = Object.entries(d.theme.spawns).map(([id, weight]) => ({ id, weight }));
  const count = 3 + amb.wave + Math.floor(G.floor / 3);

  for (let i = 0; i < count; i++) {
    const spot = d.freeTileIn(amb.room, G.rng);
    const wx = spot.tx * CFG.TILE + CFG.TILE / 2;
    const wy = spot.ty * CFG.TILE + CFG.TILE / 2;
    if (dist(wx, wy, G.player.x, G.player.y) < 90) continue;
    const e = new Enemy(wx, wy, G.rng.weighted(table).id);
    e.aggro = true;
    e.state = 'chase';
    G.enemies.push(e);
    emit({ x: wx, y: wy, life: 0.5, size: 6, endSize: 70, colour: PAL.blood,
           shape: 'ring', fade: 'sharp', glow: 1.1 });
  }
  setObjective(`Ambushed. Wave ${amb.wave} of ${amb.waves}. Kill them all.`, 'danger');
  if (amb.wave > 1) { Sound.play('roar'); Camera.addShake(8); }
}

function endAmbush(won) {
  const amb = G.ambush;
  const d = G.dungeon;
  if (!amb.active) return;
  for (const dr of amb.doors) d.set(dr.tx, dr.ty, T.DOOR);
  amb.room.cleared = true;
  amb.active = false;

  if (won) {
    const c = amb.room.centreWorld();
    G.pickups.push(new Pickup(c.x, c.y, 'item', vaultLoot(G.rng, G.floor + 1, G.player.stats.luck)));
    for (let i = 0; i < 6; i++) {
      G.pickups.push(new Pickup(c.x + fxRand.gauss(0, 22), c.y + fxRand.gauss(0, 22), 'embers', G.rng.int(8, 16)));
    }
    Sound.play('unlock');
    logLine('Doors open. Something got left behind.');
  }
  refreshObjective();
}

function sealBossRoom() {
  const d = G.dungeon;
  const room = d.rooms.find(r => r.type === 'boss');
  if (!room) return;
  Flash.fire(d.theme.accent, 0.25, 500);
}

function onBossDefeated(boss) {
  G.bossActive = null;

  if (G.floor === CFG.MAX_FLOORS) {
    setTimeout(() => showGameOver(true), 1600);
    return;
  }

  const d = G.dungeon;
  const room = d.rooms.find(r => r.type === 'boss');
  if (room) {
    const tx = Math.floor(room.cx);
    const ty = Math.floor(room.cy) + 2;
    d.set(tx, ty, T.STAIRS);
    d.stairsTile = { tx, ty };
    emit({
      x: tx * CFG.TILE + CFG.TILE / 2, y: ty * CFG.TILE + CFG.TILE / 2,
      life: 1.2, size: 10, endSize: 200, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1.4,
    });
    Sound.play('stairs');
    logLine('A stair opens where the floor was.');
  }
}

function descend() {
  if (G.state !== 'playing') return;

  const next = G.floor + 1;
  if (next > CFG.MAX_FLOORS) { showGameOver(true); return; }

  G.state = 'transition';
  G.stats.floors++;
  Sound.play('stairs');
  Sound.stopDrone();

  showTransition(next, () => {
    buildFloor(next);
    G.state = 'playing';
    logLine(`<i>${G.dungeon.theme.blurb}</i>`);
  });
}

let fovTimer = 0;
let flowTimer = 0;

function updateWorld(dt) {
  const p = G.player;
  const d = G.dungeon;
  if (!p || !d) return;

  G.elapsed += dt;
  G.stats.time += dt;
  if (G.streakTimer > 0) {
    G.streakTimer -= dt;
    if (G.streakTimer <= 0) G.streak = 0;
  }

  Input.apply(p);
  p.update(dt, d);

  flowTimer -= dt;
  if (flowTimer <= 0) {
    flowTimer = 0.2;
    G.flow.rebuild(p.x, p.y);
  }

  fovTimer -= dt;
  if (fovTimer <= 0) {
    fovTimer = 0.06;
    d.computeFOV(p.x, p.y, p.fovTiles());
  }

  for (const e of G.enemies) e.update(dt, d, p);
  for (const a of G.allies) a.update(dt, d, p);

  for (const proj of G.projectiles) proj.update(dt, d);
  for (const t of G.thrown) t.update(dt);
  for (const h of G.hazards) h.update(dt);

  updateCave(dt);
  updateAmbush(dt);
  updateTutorial(dt);
  updateShockwaves(dt);
  updateBeams(dt);

  for (const pk of G.pickups) pk.update(dt);

  ParticlePool.update(dt, d);
  Floats.update(dt);
  Decals.update(dt);
  Flash.update(dt);

  compact(G.enemies);
  compact(G.projectiles);
  compact(G.thrown);
  compact(G.hazards);
  compact(G.pickups);
  compact(G.allies);

  const before = G.roomsCleared;
  G.roomsCleared = G.enemies.length === 0;
  if (G.roomsCleared && !before && d.stairsTile) {
    logLine('Nothing left. The stair\'s lit.', 'warn');
  }

  G.whisperTimer -= dt;
  if (G.whisperTimer <= 0) {
    G.whisperTimer = fxRand.float(28, 60);
    if (G.enemies.length > 0) logLine(`<i>${fxRand.pick(IDLE_WHISPERS)}</i>`);
  }

  const lead = normalise(G.mouse.wx - p.x, G.mouse.wy - p.y);
  Camera.update(dt, p.x, p.y, lead.x, lead.y);

  refreshAbilityRack();
  updateVignette(p);

}

let menuDrift = 0;
let menuSettle = 0;
let baseZoom = 1;
let menuAnchorX = 0;
let menuAnchorY = 0;
let lastTime = 0;
let accumulator = 0;
let hudTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);

  // backgrounded tabs hand you garbage deltas
  const raw = clamp((now - lastTime) / 1000, 0, 0.25);
  lastTime = now;
  if (raw <= 0) return;

  const running = G.state === 'playing';

  if (running) {
    const dt = HitStop.consume(raw);
    accumulator += dt;

    let steps = 0;
    while (accumulator >= CFG.FIXED_STEP && steps < CFG.MAX_STEPS) {
      updateWorld(CFG.FIXED_STEP);
      accumulator -= CFG.FIXED_STEP;
      steps++;
      if (G.state !== 'playing') break;
    }
    if (steps >= CFG.MAX_STEPS) accumulator = 0;

    hudTimer -= raw;
    if (hudTimer <= 0) {
      hudTimer = 0.12;
      refreshHud();
    }
  } else if (G.dungeon) {
    menuDrift += raw * 0.06;
    menuSettle = Math.min(1, menuSettle + raw * 0.22);
    const dx = Math.cos(menuDrift) * 46;
    const dy = Math.sin(menuDrift * 0.73) * 30;
    Camera.targetZoom = baseZoom * (lerp(1.16, 1.0, Ease.inOutCubic(menuSettle)) + Math.sin(menuDrift * 0.5) * 0.012);
    ParticlePool.update(raw * 0.35, G.dungeon);
    Camera.update(raw, menuAnchorX + dx, menuAnchorY + dy, 0, 0);
  }

  if (G.dungeon) Renderer.draw(raw);
}

function bindMenu() {
  for (const id of ['kindling', 'warden', 'ashen']) {
    const btn = $('btn-' + id);
    if (!btn) continue;
    btn.addEventListener('click', () => {
      Sound.init();
      Sound.resume();
      closeOverlay('menu');
      startRun(undefined, id);
      logLine(`Running on <b>${DIFFICULTY[id].name}</b>.`);
    });
  }

  $('btn-bestiary').addEventListener('click', () => {
    renderBestiary();
    openOverlay('bestiary');
  });
  $('btn-closebes').addEventListener('click', () => closeOverlay('bestiary'));

  $('btn-seed').addEventListener('click', () => {
    const raw = window.prompt('Enter a seed (any text or number):', String(Date.now() % 100000));
    if (raw === null) return;
    let seed = 0;
    for (let i = 0; i < raw.length; i++) seed = (seed * 31 + raw.charCodeAt(i)) >>> 0;
    Sound.init();
    Sound.resume();
    closeOverlay('menu');
    startRun(seed || 1, G.rules ? G.rules.id : 'warden');
    logLine(`Seed <b>${raw}</b>.`);
  });

  $('btn-help').addEventListener('click', () => {
    closeOverlay('menu');
    openOverlay('help');
  });
  $('btn-help-close').addEventListener('click', () => {
    closeOverlay('help');
    openOverlay('menu');
  });

  $('btn-resume').addEventListener('click', togglePause);

  $('btn-abandon').addEventListener('click', () => {
    closeOverlay('pause');
    Sound.stopDrone();
    G.state = 'gameover';
    showGameOver(false);
  });

  $('btn-closeinv').addEventListener('click', closeInventory);

  $('btn-retry').addEventListener('click', () => {
    closeOverlay('gameover');
    startRun(undefined, G.rules ? G.rules.id : 'warden');
  });

  $('inventory').addEventListener('click', e => {
    if (e.target.id === 'inventory') closeInventory();
  });
}

function titleVista(d) {
  let best = null;
  for (const r of d.rooms) {
    let braziers = 0;
    for (let ty = r.y; ty < r.y + r.h; ty++) {
      for (let tx = r.x; tx < r.x + r.w; tx++) {
        if (d.get(tx, ty) === T.BRAZIER) braziers++;
      }
    }
    const score = braziers * 4 + Math.min(r.w * r.h, 110) * 0.06;
    if (!best || score > best.score) best = { room: r, score };
  }
  return best ? best.room : d.entry;
}

const Intro = {
  timers: [],
  running: false,
  lines: [
    'The fire was never yours.',
    "It was handed down. Nobody asked if you wanted it.",
    "Eleven floors down, it's going out.",
  ],

  start() {
    const el = $('intro');
    const menu = $('menu');
    if (!el) { if (menu) menu.classList.add('lit'); return; }

    let seen = false;
    try { seen = sessionStorage.getItem('ef-intro') === 'seen'; } catch (e) {}
    if (seen) { this.finish(true); return; }

    this.running = true;
    document.body.classList.add('intro-running');
    const card = $('intro-card');

    let t = 900;
    for (const line of this.lines) {
      this.at(t, () => { card.textContent = line; card.classList.add('show'); });
      this.at(t + 2500, () => card.classList.remove('show'));
      t += 3400;
    }
    this.at(1200, () => $('intro-skip').classList.add('show'));
    this.at(t - 500, () => { el.classList.add('lift'); Sound.init(); });
    this.at(t + 1500, () => this.finish(false));

    const skip = () => this.skip();
    this._skip = skip;
    addEventListener('keydown', skip);
    addEventListener('pointerdown', skip);
  },

  at(ms, fn) { this.timers.push(setTimeout(fn, ms)); },

  skip() { if (this.running) this.finish(false); },

  finish(instant) {
    for (const id of this.timers) clearTimeout(id);
    this.timers.length = 0;
    this.running = false;
    try { sessionStorage.setItem('ef-intro', 'seen'); } catch (e) {}
    if (this._skip) {
      removeEventListener('keydown', this._skip);
      removeEventListener('pointerdown', this._skip);
      this._skip = null;
    }
    document.body.classList.remove('intro-running');
    const el = $('intro');
    if (el) { el.classList.add('lift', 'gone'); }
    const menu = $('menu');
    if (menu) menu.classList.add('lit');
    menuSettle = instant ? 1 : 0;
  },
};

function boot() {
  Renderer.init();
  Input.init();
  loadSlain();
  bindMenu();

  G.rules = DIFFICULTY.warden;
  G.rng = new Rand((Math.random() * 0xFFFFFFFF) >>> 0);
  G.floor = 1;
  G.dungeon = new Dungeon(CFG.MAP_W, CFG.MAP_H, G.rng, 1);
  Renderer.resetChunks();
  G.flow = new FlowField(G.dungeon);
  const vista = titleVista(G.dungeon);
  const c = vista ? vista.centreWorld() : { x: 200, y: 200 };
  Camera.snapTo(c.x, c.y);
  Camera.zoom = Camera.targetZoom = baseZoom * 1.16;
  menuAnchorX = c.x;
  menuAnchorY = c.y;
  G.dungeon.computeFOV(c.x, c.y, CFG.FOV_MAX * 2.2);

  lastTime = performance.now();
  requestAnimationFrame(frame);
  Intro.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
