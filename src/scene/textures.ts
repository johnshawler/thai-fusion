/**
 * Every surface in the scene is painted at runtime on a 2D canvas, so the site ships
 * no texture or model files. Each function returns a ready-to-use three.js texture.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Small deterministic PRNG so the scene looks identical on every visit. */
export function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint(w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void, wrap = false): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  if (wrap) tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

function grains(ctx: Ctx, w: number, h: number, size: number, count: number, r: () => number): void {
  ctx.fillStyle = '#e9e3d2';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const len = size * (0.8 + r() * 0.45);
    // Draw each grain at wrapped offsets so the texture tiles without a seam.
    for (const ox of [0, -w, w]) {
      ctx.save();
      ctx.translate(x + ox, y);
      ctx.rotate(r() * TAU);
      ctx.beginPath();
      ctx.ellipse(0, 0, len, len * 0.46, 0, 0, TAU);
      ctx.fillStyle = `hsl(${44 + r() * 8} ${18 + r() * 16}% ${91 + r() * 7}%)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 96, 62, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function dots(ctx: Ctx, w: number, h: number, count: number, radius: number, colors: string[], r: () => number): void {
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, radius * (0.7 + r() * 0.6), 0, TAU);
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    ctx.fill();
  }
}

function blob(ctx: Ctx, x: number, y: number, w: number, h: number, rot: number, fill: string | CanvasGradient, round = 0.35): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * round);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function salmonFill(ctx: Ctx, size: number): CanvasGradient {
  const g = ctx.createLinearGradient(-size, -size, size, size);
  g.addColorStop(0, '#ff9a5c');
  g.addColorStop(1, '#ee6a36');
  return g;
}

export type Filling = 'salmon' | 'tuna' | 'cucumber';

/** Cut face of a classic maki: nori outside, rice, filling in the middle. */
export function makiCap(filling: Filling, seed: number): CanvasTexture {
  return paint(512, 512, (ctx, w) => {
    const r = rng(seed);
    const c = w / 2;
    grains(ctx, w, w, 27, 520, r);
    if (filling === 'salmon') {
      blob(ctx, c - 34, c + 6, 150, 138, 0.2, salmonFill(ctx, 90));
      ctx.strokeStyle = 'rgba(255, 228, 205, 0.8)';
      ctx.lineWidth = 6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(c - 90 + i * 34, c - 40);
        ctx.quadraticCurveTo(c - 50 + i * 34, c, c - 60 + i * 34, c + 56);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(c + 70, c - 10, 6, c + 70, c - 10, 70);
      g.addColorStop(0, '#e6e08c');
      g.addColorStop(1, '#86a83e');
      blob(ctx, c + 72, c - 8, 96, 128, -0.15, g, 0.5);
    } else if (filling === 'tuna') {
      const g = ctx.createLinearGradient(c - 90, c - 90, c + 90, c + 90);
      g.addColorStop(0, '#c9303f');
      g.addColorStop(1, '#9a1626');
      blob(ctx, c, c, 196, 176, 0.12, g, 0.3);
      ctx.strokeStyle = 'rgba(255, 170, 170, 0.22)';
      ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(c - 80, c + i * 30 - 10);
        ctx.quadraticCurveTo(c, c + i * 30 + 12, c + 80, c + i * 30 - 6);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(c, c, 96, 0, TAU);
      ctx.fillStyle = '#3f7d3a';
      ctx.fill();
      const g = ctx.createRadialGradient(c, c, 10, c, c, 86);
      g.addColorStop(0, '#f1f6c9');
      g.addColorStop(1, '#bfdc8a');
      ctx.beginPath();
      ctx.arc(c, c, 84, 0, TAU);
      ctx.fillStyle = g;
      ctx.fill();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        ctx.save();
        ctx.translate(c + Math.cos(a) * 38, c + Math.sin(a) * 38);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 5.5, 0, 0, TAU);
        ctx.fillStyle = 'rgba(245, 247, 214, 0.95)';
        ctx.fill();
        ctx.restore();
      }
    }
    // Nori wrapper.
    ctx.beginPath();
    ctx.arc(c, c, c - 13, 0, TAU);
    ctx.strokeStyle = '#0c1611';
    ctx.lineWidth = 30;
    ctx.stroke();
  });
}

/** Cut face of an inside-out roll: rice outside, nori ring, three fillings. */
export function uramakiCap(seed: number, topping: 'tobiko' | 'sesame'): CanvasTexture {
  return paint(512, 512, (ctx, w) => {
    const r = rng(seed);
    const c = w / 2;
    grains(ctx, w, w, 26, 560, r);
    // Roe or sesame clinging to the rim.
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU;
      const d = c - 4 - r() * 26;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 5 + r() * 3, 0, TAU);
      ctx.fillStyle = topping === 'tobiko' ? ['#ff7a1c', '#ff9a2e', '#f2600f'][i % 3] : ['#f1e2b8', '#1a1a17', '#e6d29c'][i % 3];
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(c, c, 128, 0, TAU);
    ctx.fillStyle = '#0c1611';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 116, 0, TAU);
    ctx.fillStyle = '#f0ebdc';
    ctx.fill();
    // Crab stick, avocado, cucumber.
    blob(ctx, c - 44, c - 34, 96, 84, 0.3, '#fbf6ef', 0.3);
    ctx.strokeStyle = '#e8503a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(c - 44, c - 34, 44, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();
    const g = ctx.createRadialGradient(c + 48, c - 22, 4, c + 48, c - 22, 60);
    g.addColorStop(0, '#e6e08c');
    g.addColorStop(1, '#86a83e');
    blob(ctx, c + 50, c - 20, 86, 104, -0.3, g, 0.5);
    blob(ctx, c - 4, c + 62, 120, 62, 0.05, '#c4e08f', 0.3);
    ctx.strokeStyle = '#3f7d3a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(c - 58, c + 90);
    ctx.lineTo(c + 50, c + 92);
    ctx.stroke();
  });
}

/** Rice with roe or sesame, wrapped around the side of an inside-out roll. */
export function riceSide(seed: number, topping: 'tobiko' | 'sesame' | 'plain'): CanvasTexture {
  return paint(1024, 160, (ctx, w, h) => {
    const r = rng(seed);
    grains(ctx, w, h, 19, 420, r);
    if (topping === 'tobiko') dots(ctx, w, h, 1500, 5, ['#ff7a1c', '#ff9a2e', '#f2600f', '#ffb04a'], r);
    if (topping === 'sesame') {
      for (let i = 0; i < 300; i++) {
        ctx.save();
        ctx.translate(r() * w, r() * h);
        ctx.rotate(r() * TAU);
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4.5, 0, 0, TAU);
        ctx.fillStyle = i % 3 === 0 ? '#191916' : '#ecd9a6';
        ctx.fill();
        ctx.restore();
      }
    }
  }, true);
}

export function riceBody(seed: number): CanvasTexture {
  return paint(512, 512, (ctx, w, h) => grains(ctx, w, h, 30, 420, rng(seed)), true);
}

export function nori(seed: number): CanvasTexture {
  return paint(512, 128, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = '#0d1712';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${40 + r() * 40}, ${70 + r() * 50}, ${50 + r() * 30}, ${0.05 + r() * 0.12})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 2);
    }
  }, true);
}

export function fish(kind: 'salmon' | 'tuna'): CanvasTexture {
  return paint(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    if (kind === 'salmon') {
      g.addColorStop(0, '#ff9c5e');
      g.addColorStop(1, '#f06c38');
    } else {
      g.addColorStop(0, '#cf3445');
      g.addColorStop(1, '#a1182a');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = kind === 'salmon' ? 'rgba(255, 232, 212, 0.82)' : 'rgba(255, 160, 165, 0.2)';
    ctx.lineWidth = kind === 'salmon' ? 9 : 6;
    for (let x = -120; x < w + 60; x += kind === 'salmon' ? 50 : 40) {
      ctx.beginPath();
      ctx.moveTo(x, -10);
      ctx.quadraticCurveTo(x + 80, h * 0.45, x + 70, h + 10);
      ctx.stroke();
    }
  });
}

export function limeCap(): CanvasTexture {
  return paint(512, 512, (ctx, w) => {
    const c = w / 2;
    ctx.fillStyle = '#3c7a26';
    ctx.fillRect(0, 0, w, w);
    ctx.beginPath();
    ctx.arc(c, c, 238, 0, TAU);
    ctx.fillStyle = '#eef3cf';
    ctx.fill();
    const g = ctx.createRadialGradient(c, c, 20, c, c, 222);
    g.addColorStop(0, '#e2ef9a');
    g.addColorStop(1, '#a9cf45');
    ctx.beginPath();
    ctx.arc(c, c, 220, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    const r = rng(7);
    ctx.strokeStyle = 'rgba(255, 255, 230, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 420; i++) {
      const a = r() * TAU;
      const d = 40 + r() * 170;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d);
      ctx.lineTo(c + Math.cos(a) * (d + 16), c + Math.sin(a) * (d + 16));
      ctx.stroke();
    }
    ctx.strokeStyle = '#f2f6d8';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * 222, c + Math.sin(a) * 222);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(c, c, 20, 0, TAU);
    ctx.fillStyle = '#f2f6d8';
    ctx.fill();
  });
}

export function leaf(): CanvasTexture {
  return paint(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#1d5527');
    g.addColorStop(0.5, '#2c7434');
    g.addColorStop(1, '#1d5527');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(150, 200, 120, 0.5)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    for (let y = 40; y < h - 20; y += 44) {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(w / 2, y + 30);
        ctx.quadraticCurveTo(w / 2 + dir * 50, y + 20, w / 2 + dir * 118, y - 34);
        ctx.stroke();
      }
    }
  });
}
