(function (global) {
const THEMES = {
  sunset: {
    sky: [
      [0, '#080b26'],
      [0.4, '#33205a'],
      [0.72, '#a8425f'],
      [0.9, '#f0764f'],
      [1, '#ffb067']
    ],
    sun: { x: 0.69, y: 0.79, r: 0.078, core: '#fff1c7', glow: 'rgba(255,146,74,0.6)' },
    ridgeFar: ['#8a4368', '#d06a5a'],
    ridgeNear: ['#341a40', '#5a2a49'],
    ridgeBase: 0.045,
    ridgeAmp: 0.135,
    ridgeRoughness: 0.42,
    ridgeFarAmp: 0.15,
    ground: ['#3d1f2c', '#120a12'],
    shoulder: ['#55303a', '#1d1219'],
    road: ['#7a4740', '#221a22'],
    line: '255,232,198',
    post: '#f3dcbd',
    postGlow: 'rgba(255,196,120,0.9)',
    fog: '255,150,96',
    lamp: false,
    stars: 46,
    neon: false,
    beam: 0,
    mist: 0.12,
    vignette: 0.42
  },
  alpine: {
    sky: [
      [0, '#071424'],
      [0.45, '#23415f'],
      [0.8, '#8aa7c2'],
      [1, '#e8d5c7']
    ],
    sun: { x: 0.28, y: 0.76, r: 0.05, core: '#fff3e2', glow: 'rgba(255,224,196,0.42)' },
    ridgeFar: ['#c6d7e6', '#7e99b4'],
    ridgeNear: ['#1f3143', '#3a5068'],
    ridgeBase: 0.04,
    ridgeAmp: 0.2,
    ridgeRoughness: 0.56,
    ridgeFarAmp: 0.25,
    ground: ['#66798c', '#1d2836'],
    shoulder: ['#8c9db0', '#2c3a4a'],
    road: ['#8695a7', '#202832'],
    line: '246,249,253',
    post: '#ff7a2f',
    postGlow: 'rgba(255,120,50,0.85)',
    fog: '226,236,246',
    lamp: false,
    stars: 30,
    neon: false,
    beam: 0.02,
    mist: 0.22,
    vignette: 0.4
  },
  night: {
    sky: [
      [0, '#01030a'],
      [0.5, '#050d1e'],
      [0.85, '#0e2038'],
      [1, '#1a3450']
    ],
    sun: null,
    ridgeFar: ['#0f2038', '#17304c'],
    ridgeNear: ['#060d18', '#0c1828'],
    ridgeBase: 0.03,
    ridgeAmp: 0.1,
    ridgeRoughness: 0.38,
    ridgeFarAmp: 0.13,
    ground: ['#0a111b', '#02050a'],
    shoulder: ['#131c29', '#05090f'],
    road: ['#2c3645', '#0b1018'],
    line: '238,244,252',
    post: '#ffb84a',
    postGlow: 'rgba(255,196,110,0.95)',
    fog: '14,28,48',
    lamp: true,
    stars: 120,
    neon: true,
    beam: 0.9,
    mist: 0.1,
    vignette: 0.5
  },
  summit: {
    sky: [
      [0, '#0c1b3a'],
      [0.38, '#2a4c85'],
      [0.72, '#d98a6a'],
      [0.9, '#ffc27a'],
      [1, '#ffe3b0']
    ],
    sun: { x: 0.72, y: 0.8, r: 0.06, core: '#fff4d6', glow: 'rgba(255,170,96,0.55)' },
    ridgeFar: ['#b7c4d8', '#7d8ca8'],
    ridgeNear: ['#4a4458', '#2a2636'],
    ridgeBase: 0.045,
    ridgeAmp: 0.17,
    ridgeRoughness: 0.46,
    ridgeFarAmp: 0.18,
    ground: ['#5a4636', '#1d1612'],
    shoulder: ['#8a6a4c', '#3a2b20'],
    road: ['#6a6a70', '#232327'],
    line: '255,236,206',
    post: '#ff5a4a',
    postGlow: 'rgba(255,120,90,0.9)',
    fog: '255,190,140',
    lamp: false,
    stars: 24,
    neon: false,
    beam: 0,
    mist: 0.16,
    vignette: 0.44
  },
  tuscan: {
    sky: [
      [0, '#1258a8'],
      [0.42, '#3d92da'],
      [0.78, '#a9d6f4'],
      [1, '#f6ecd8']
    ],
    sun: { x: 0.8, y: 0.92, r: 0.046, core: '#fffbe9', glow: 'rgba(255,236,176,0.58)' },
    ridgeFar: ['#7fa9c9', '#a7c4d9'],
    ridgeNear: ['#1d6438', '#0b3a22'],
    ridgeBase: 0.045,
    ridgeAmp: 0.085,
    ridgeRoughness: 0.36,
    ridgeFarAmp: 0.11,
    ground: ['#2f7f3c', '#12381f'],
    shoulder: ['#e4dccb', '#8d8574'],
    road: ['#6d727a', '#23272d'],
    line: '250,250,246',
    post: '#f5f1e8',
    postGlow: 'rgba(255,110,50,0.9)',
    fog: '226,239,250',
    lamp: false,
    stars: 0,
    neon: false,
    beam: 0,
    mist: 0.07,
    vignette: 0.36
  }
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRidge(rand, size = 65) {
  const pts = new Float32Array(size);
  pts[0] = rand();
  pts[size - 1] = rand();
  let step = size - 1;
  let scale = 1;
  while (step > 1) {
    const half = step >> 1;
    for (let i = half; i < size - 1; i += step) {
      pts[i] = (pts[i - half] + pts[i + half]) / 2 + (rand() - 0.5) * scale;
    }
    step = half;
    scale *= 0.5;
  }
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < size; i += 1) {
    if (pts[i] < min) min = pts[i];
    if (pts[i] > max) max = pts[i];
  }
  const span = max - min || 1;
  for (let i = 0; i < size; i += 1) pts[i] = (pts[i] - min) / span;
  return pts;
}

function ridgeNoise(rand, roughness, levels = 4) {
  const base = makeRidge(rand, 33);
  const detail = new Float32Array(base.length);
  for (let i = 0; i < base.length; i += 1) detail[i] = base[i];
  let out = detail;
  for (let l = 1; l < levels; l += 1) {
    const n = detail.length - 1;
    const next = new Float32Array(n + n + 1);
    const r2 = seededRandom(Math.floor(rand() * 1e9));
    for (let i = 0; i < n; i += 1) {
      next[i * 2] = out[i];
      next[i * 2 + 1] = (out[i] + out[i + 1]) / 2 + (r2() - 0.5) * roughness * 0.22;
    }
    next[n * 2] = out[n];
    out = next;
  }
  return out;
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

class RoadScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.time = 0;
    this.shakeTime = 0;
    this.engineId = null;
    this.engine = null;
    this.theme = null;
    this.farRidge = null;
    this.nearRidge = null;
    this.stars = [];
  }

  setEngine(engine) {
    this.engine = engine;
    this.engineId = engine.id;
    this.theme = THEMES[engine.scene.theme];
    const rand = seededRandom(engine.id === 'peugeot' ? 1337 : engine.id === 'audi' ? 4242 : engine.id === 'ferrari' ? 2004 : engine.id === 'p208' ? 20816 : 787);
    this.farRidge = ridgeNoise(rand, this.theme.ridgeRoughness, 4);
    this.nearRidge = ridgeNoise(rand, this.theme.ridgeRoughness * 0.85, 3);
    this.stars = [];
    for (let i = 0; i < this.theme.stars; i += 1) {
      this.stars.push({
        x: rand(),
        y: Math.pow(rand(), 1.5) * 0.78,
        r: 0.6 + rand() * 1.3,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.8,
        alpha: 0.35 + rand() * 0.6
      });
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(40, Math.round(rect.width * dpr));
    const h = Math.max(40, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = dpr;
  }

  drawSky(ctx, W, H, horizonY, theme) {
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 4);
    theme.sky.forEach(([stop, color]) => sky.addColorStop(stop, color));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 4);

    if (theme.stars > 0) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < this.stars.length; i += 1) {
        const star = this.stars[i];
        const twinkle = 0.62 + 0.38 * Math.sin(this.time * star.speed + star.phase);
        ctx.globalAlpha = star.alpha * twinkle * (theme.stars > 80 ? 0.9 : 0.55);
        const sy = star.y * horizonY;
        const fade = clamp(1 - sy / (horizonY * 0.92), 0.1, 1);
        ctx.globalAlpha *= fade;
        ctx.beginPath();
        ctx.arc(star.x * W, sy, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (theme.sun) {
      const sx = theme.sun.x * W;
      const sy = horizonY - (1 - theme.sun.y) * H * 0.4;
      const radius = theme.sun.r * H;
      const glow = ctx.createRadialGradient(sx, sy, radius * 0.3, sx, sy, radius * 7);
      glow.addColorStop(0, theme.sun.glow);
      glow.addColorStop(0.35, theme.sun.glow.replace(/0\.\d+\)/, '0.22)'));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - radius * 7, sy - radius * 7, radius * 14, radius * 14);
      ctx.fillStyle = theme.sun.core;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const bands = theme.mist;
    for (let i = 0; i < 5; i += 1) {
      const bandY = horizonY - H * (0.035 + i * 0.042);
      const bandX = ((i * 0.37 + this.time * 0.004 + (this.engineId === 'audi' ? 0.4 : this.engineId === 'ferrari' ? 0.22 : this.engineId === 'p208' ? 0.31 : 0.05)) % 1.25) * W - W * 0.15;
      const bandW = W * (0.34 + i * 0.05);
      const bandH = H * (0.012 + i * 0.003);
      const grad = ctx.createRadialGradient(bandX, bandY, 0, bandX, bandY, bandW);
      const light = this.engineId === 'mazda' ? '160,190,230' : this.engineId === 'audi' ? '235,240,248' : this.engineId === 'ferrari' ? '232,242,255' : this.engineId === 'p208' ? '255,212,186' : '255,190,150';
      grad.addColorStop(0, `rgba(${light},${bands * (0.5 + i * 0.12)})`);
      grad.addColorStop(1, `rgba(${light},0)`);
      ctx.fillStyle = grad;
      ctx.save();
      ctx.translate(bandX, bandY);
      ctx.scale(1, bandH / bandW);
      ctx.translate(-bandX, -bandY);
      ctx.beginPath();
      ctx.arc(bandX, bandY, bandW, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  ridgeShape(ctx, ridge, W, H, horizonY, base, amp, shift) {
    const count = ridge.length;
    ctx.beginPath();
    const firstX = -W * 0.12 + shift;
    const width = W * 1.24;
    ctx.moveTo(firstX, horizonY + 8);
    for (let i = 0; i < count; i += 1) {
      const x = firstX + (i / (count - 1)) * width;
      const y = horizonY + 4 - (base + amp * ridge[i]) * H;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(firstX + width, horizonY + 8);
    ctx.closePath();
  }

  drawRidges(ctx, W, H, horizonY, theme, shift) {
    const farGrad = ctx.createLinearGradient(0, horizonY - (theme.ridgeBase + theme.ridgeAmp + theme.ridgeFarAmp) * H, 0, horizonY + 6);
    farGrad.addColorStop(0, theme.ridgeFar[0]);
    farGrad.addColorStop(1, theme.ridgeFar[1]);
    this.ridgeShape(ctx, this.farRidge, W, H, horizonY, theme.ridgeBase + theme.ridgeAmp * 0.55, theme.ridgeFarAmp, shift * 0.35);
    ctx.fillStyle = farGrad;
    ctx.fill();

    if (this.engineId === 'audi' || this.engineId === 'p208') {
      ctx.save();
      const cutY = horizonY - (theme.ridgeBase + theme.ridgeAmp * 0.55 + theme.ridgeFarAmp * 0.44) * H;
      ctx.beginPath();
      ctx.rect(0, 0, W, cutY);
      ctx.clip();
      this.ridgeShape(ctx, this.farRidge, W, H, horizonY, theme.ridgeBase + theme.ridgeAmp * 0.55, theme.ridgeFarAmp, shift * 0.35);
      ctx.fillStyle = 'rgba(244,249,255,0.82)';
      ctx.fill();
      ctx.restore();
    }

    const nearGrad = ctx.createLinearGradient(0, horizonY - (theme.ridgeBase + theme.ridgeAmp) * H, 0, horizonY + 8);
    nearGrad.addColorStop(0, theme.ridgeNear[0]);
    nearGrad.addColorStop(1, theme.ridgeNear[1]);
    this.ridgeShape(ctx, this.nearRidge, W, H, horizonY, theme.ridgeBase, theme.ridgeAmp, shift);
    ctx.fillStyle = nearGrad;
    ctx.fill();
  }

  drawHood(ctx, W, H, cx, by, state) {
    const theme = this.theme;
    const topGlow = theme.sun ? 'rgba(255,180,120,0.16)' : 'rgba(140,180,255,0.1)';
    const drawMirrors = (body, edge, widthF, heightF, yF) => {
      const mw = W * widthF;
      const mh = H * heightF;
      [-1, 1].forEach(side => {
        const mx = cx + side * (W * 0.452) - mw / 2;
        const my = by - H * yF;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        roundedRect(ctx, mx + side * mw * 0.22, my + mh * 0.55, mw * 0.55, mh * 0.75, mh * 0.2);
        ctx.fill();
        const g = ctx.createLinearGradient(0, my, 0, my + mh);
        g.addColorStop(0, edge);
        g.addColorStop(1, body);
        ctx.fillStyle = g;
        roundedRect(ctx, mx, my, mw, mh, mh * 0.42);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        roundedRect(ctx, mx + mw * 0.12, my + mh * 0.12, mw * 0.76, mh * 0.24, mh * 0.12);
        ctx.fill();
        ctx.restore();
      });
    };

    if (this.engineId === 'p208') {
      const wingY = by - H * 0.3;
      [-1, 1].forEach(side => {
        ctx.strokeStyle = '#15181d';
        ctx.lineWidth = Math.max(2, H * 0.009);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + side * W * 0.07, by - H * 0.19);
        ctx.quadraticCurveTo(cx + side * W * 0.13, wingY + H * 0.07, cx + side * W * 0.19, wingY + H * 0.02);
        ctx.stroke();
      });
      ctx.save();
      const wingGrad = ctx.createLinearGradient(0, wingY - H * 0.02, 0, wingY + H * 0.04);
      wingGrad.addColorStop(0, '#3a3f48');
      wingGrad.addColorStop(0.45, '#1b1e24');
      wingGrad.addColorStop(1, '#08090c');
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      roundedRect(ctx, cx - W * 0.31, wingY + H * 0.014, W * 0.62, H * 0.042, 7);
      ctx.fill();
      ctx.fillStyle = wingGrad;
      roundedRect(ctx, cx - W * 0.305, wingY - H * 0.01, W * 0.61, H * 0.034, 8);
      ctx.fill();
      const plateGrad = ctx.createLinearGradient(0, wingY - H * 0.034, 0, wingY + H * 0.05);
      plateGrad.addColorStop(0, '#ff4a5e');
      plateGrad.addColorStop(1, '#a10d24');
      [-1, 1].forEach(side => {
        const plateX = cx + side * W * 0.305 - W * 0.022;
        ctx.fillStyle = plateGrad;
        roundedRect(ctx, plateX, wingY - H * 0.034, W * 0.044, H * 0.086, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        roundedRect(ctx, plateX + W * 0.014, wingY - H * 0.016, W * 0.016, H * 0.01, 3);
        ctx.fill();
      });
      ctx.restore();
      const bodyGrad = ctx.createLinearGradient(0, wingY, 0, by);
      bodyGrad.addColorStop(0, '#ff5266');
      bodyGrad.addColorStop(0.35, '#ea1f3c');
      bodyGrad.addColorStop(0.8, '#a80f26');
      bodyGrad.addColorStop(1, '#680817');
      poly(ctx, [cx - W * 0.425, by + 6, cx - W * 0.3, by - H * 0.185, cx, by - H * 0.2, cx + W * 0.3, by - H * 0.185, cx + W * 0.425, by + 6]);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.save();
      poly(ctx, [cx - W * 0.425, by + 6, cx - W * 0.3, by - H * 0.185, cx, by - H * 0.2, cx + W * 0.3, by - H * 0.185, cx + W * 0.425, by + 6]);
      ctx.clip();
      ctx.fillStyle = topGlow;
      ctx.fillRect(cx - W * 0.45, by - H * 0.22, W * 0.9, H * 0.09);
      const carbon = ctx.createLinearGradient(0, by - H * 0.2, 0, by);
      carbon.addColorStop(0, '#23272e');
      carbon.addColorStop(0.6, '#12151a');
      carbon.addColorStop(1, '#07090c');
      ctx.fillStyle = carbon;
      poly(ctx, [cx - W * 0.105, by, cx - W * 0.078, by - H * 0.2, cx + W * 0.078, by - H * 0.2, cx + W * 0.105, by]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.055)';
      ctx.lineWidth = 1;
      for (let i = -14; i <= 14; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * W * 0.008, by - H * 0.2);
        ctx.lineTo(cx + i * W * 0.014, by);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.beginPath();
      ctx.ellipse(cx - W * 0.26, by - H * 0.088, H * 0.034, H * 0.025, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15181d';
      ctx.font = `800 ${Math.round(H * 0.038)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('208', cx - W * 0.26, by - H * 0.086);
      ctx.save();
      ctx.translate(cx + W * 0.255, by - H * 0.1);
      ctx.rotate(0.07);
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.font = `800 ${Math.round(H * 0.044)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      ctx.fillText('PEUGEOT', 0, 0);
      ctx.restore();
      const edgeShade = ctx.createLinearGradient(cx - W * 0.43, 0, cx + W * 0.43, 0);
      edgeShade.addColorStop(0, 'rgba(10,4,8,0.5)');
      edgeShade.addColorStop(0.16, 'rgba(10,4,8,0)');
      edgeShade.addColorStop(0.84, 'rgba(10,4,8,0)');
      edgeShade.addColorStop(1, 'rgba(10,4,8,0.5)');
      ctx.fillStyle = edgeShade;
      ctx.fillRect(cx - W * 0.45, by - H * 0.22, W * 0.9, H * 0.24);
      ctx.restore();
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(cx + side * W * 0.2, by - H * 0.13);
        ctx.rotate(side * 0.16);
        ctx.fillStyle = '#101318';
        for (let i = 0; i < 3; i += 1) {
          roundedRect(ctx, -W * 0.048, -H * 0.036 + i * H * 0.02, W * 0.096, H * 0.011, 4);
          ctx.fill();
        }
        ctx.restore();
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.295, by - H * 0.186);
      ctx.quadraticCurveTo(cx, by - H * 0.201, cx + W * 0.295, by - H * 0.186);
      ctx.stroke();
      const cowl = ctx.createLinearGradient(0, by - H * 0.066, 0, by + 4);
      cowl.addColorStop(0, 'rgba(8,10,14,0)');
      cowl.addColorStop(0.4, 'rgba(8,10,14,0.92)');
      cowl.addColorStop(1, '#04060a');
      ctx.fillStyle = cowl;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.465, by - H * 0.072);
      ctx.quadraticCurveTo(cx, by - H * 0.032, cx + W * 0.465, by - H * 0.072);
      ctx.lineTo(cx + W * 0.53, by + 8);
      ctx.lineTo(cx - W * 0.53, by + 8);
      ctx.closePath();
      ctx.fill();
      drawMirrors('#d81b33', '#ff5f70', 0.094, 0.052, 0.084);
    } else if (this.engineId === 'peugeot') {
      const bodyGrad = ctx.createLinearGradient(0, by - H * 0.2, 0, by);
      bodyGrad.addColorStop(0, '#f6f6f2');
      bodyGrad.addColorStop(0.5, '#dbdee3');
      bodyGrad.addColorStop(1, '#a8aeb8');
      poly(ctx, [cx - W * 0.375, by + 6, cx - W * 0.252, by - H * 0.172, cx, by - H * 0.194, cx + W * 0.252, by - H * 0.172, cx + W * 0.375, by + 6]);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.save();
      poly(ctx, [cx - W * 0.375, by + 6, cx - W * 0.252, by - H * 0.172, cx, by - H * 0.194, cx + W * 0.252, by - H * 0.172, cx + W * 0.375, by + 6]);
      ctx.clip();
      ctx.fillStyle = topGlow;
      ctx.fillRect(cx - W * 0.4, by - H * 0.2, W * 0.8, H * 0.1);
      ctx.fillStyle = 'rgba(255,77,61,0.95)';
      poly(ctx, [cx - W * 0.208, by, cx - W * 0.166, by - H * 0.182, cx - W * 0.124, by - H * 0.182, cx - W * 0.16, by]);
      ctx.fill();
      poly(ctx, [cx - W * 0.142, by, cx - W * 0.112, by - H * 0.182, cx - W * 0.086, by - H * 0.182, cx - W * 0.108, by]);
      ctx.fill();
      const crease = ctx.createLinearGradient(0, by - H * 0.19, 0, by);
      crease.addColorStop(0, 'rgba(20,24,30,0.0)');
      crease.addColorStop(1, 'rgba(20,24,30,0.34)');
      ctx.fillStyle = crease;
      poly(ctx, [cx - W * 0.011, by - H * 0.194, cx + W * 0.011, by - H * 0.194, cx + W * 0.036, by, cx - W * 0.036, by]);
      ctx.fill();
      const edgeShade = ctx.createLinearGradient(cx - W * 0.38, 0, cx + W * 0.38, 0);
      edgeShade.addColorStop(0, 'rgba(5,8,14,0.4)');
      edgeShade.addColorStop(0.12, 'rgba(5,8,14,0)');
      edgeShade.addColorStop(0.88, 'rgba(5,8,14,0)');
      edgeShade.addColorStop(1, 'rgba(5,8,14,0.4)');
      ctx.fillStyle = edgeShade;
      ctx.fillRect(cx - W * 0.4, by - H * 0.2, W * 0.8, H * 0.21);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.25, by - H * 0.171);
      ctx.quadraticCurveTo(cx, by - H * 0.192, cx + W * 0.25, by - H * 0.171);
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = '#12161c';
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.translate(cx + W * 0.145 + i * W * 0.036, by - H * 0.062 - i * H * 0.022);
        ctx.rotate(-0.52);
        roundedRect(ctx, -W * 0.026, -H * 0.011, W * 0.05, H * 0.022, 3);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      const cowl = ctx.createLinearGradient(0, by - H * 0.062, 0, by + 4);
      cowl.addColorStop(0, 'rgba(8,10,14,0)');
      cowl.addColorStop(0.4, 'rgba(8,10,14,0.92)');
      cowl.addColorStop(1, '#04060a');
      ctx.fillStyle = cowl;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.46, by - H * 0.068);
      ctx.quadraticCurveTo(cx, by - H * 0.03, cx + W * 0.46, by - H * 0.068);
      ctx.lineTo(cx + W * 0.52, by + 8);
      ctx.lineTo(cx - W * 0.52, by + 8);
      ctx.closePath();
      ctx.fill();
      drawMirrors('#dfe2e6', '#f7f7f4', 0.082, 0.046, 0.078);
    } else if (this.engineId === 'audi') {
      const bodyGrad = ctx.createLinearGradient(0, by - H * 0.22, 0, by);
      bodyGrad.addColorStop(0, '#f4f6f7');
      bodyGrad.addColorStop(0.55, '#d8dde3');
      bodyGrad.addColorStop(1, '#a5adb8');
      poly(ctx, [cx - W * 0.415, by + 6, cx - W * 0.3, by - H * 0.2, cx, by - H * 0.222, cx + W * 0.3, by - H * 0.2, cx + W * 0.415, by + 6]);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.save();
      poly(ctx, [cx - W * 0.415, by + 6, cx - W * 0.3, by - H * 0.2, cx, by - H * 0.222, cx + W * 0.3, by - H * 0.2, cx + W * 0.415, by + 6]);
      ctx.clip();
      ctx.fillStyle = topGlow;
      ctx.fillRect(cx - W * 0.45, by - H * 0.23, W * 0.9, H * 0.1);
      const topY = by - H * 0.21;
      ctx.fillStyle = '#f4c12c';
      poly(ctx, [cx + W * 0.026, by, cx + W * 0.02, topY, cx + W * 0.066, topY, cx + W * 0.088, by]);
      ctx.fill();
      ctx.fillStyle = '#e23a2e';
      poly(ctx, [cx + W * 0.098, by, cx + W * 0.075, topY, cx + W * 0.092, topY, cx + W * 0.118, by]);
      ctx.fill();
      ctx.fillStyle = '#171b21';
      poly(ctx, [cx + W * 0.128, by, cx + W * 0.101, topY, cx + W * 0.15, topY, cx + W * 0.196, by]);
      ctx.fill();
      const crease = ctx.createLinearGradient(0, by - H * 0.21, 0, by);
      crease.addColorStop(0, 'rgba(20,24,30,0)');
      crease.addColorStop(1, 'rgba(20,24,30,0.32)');
      ctx.fillStyle = crease;
      poly(ctx, [cx - W * 0.012, by - H * 0.222, cx + W * 0.012, by - H * 0.222, cx + W * 0.04, by, cx - W * 0.04, by]);
      ctx.fill();
      const edgeShade = ctx.createLinearGradient(cx - W * 0.42, 0, cx + W * 0.42, 0);
      edgeShade.addColorStop(0, 'rgba(5,8,14,0.45)');
      edgeShade.addColorStop(0.14, 'rgba(5,8,14,0)');
      edgeShade.addColorStop(0.86, 'rgba(5,8,14,0)');
      edgeShade.addColorStop(1, 'rgba(5,8,14,0.45)');
      ctx.fillStyle = edgeShade;
      ctx.fillRect(cx - W * 0.45, by - H * 0.23, W * 0.9, H * 0.24);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.295, by - H * 0.199);
      ctx.quadraticCurveTo(cx, by - H * 0.22, cx + W * 0.295, by - H * 0.199);
      ctx.stroke();
      ctx.save();
      ctx.translate(cx - W * 0.085, by - H * 0.176);
      ctx.scale(1, 0.68);
      ctx.strokeStyle = '#14181e';
      ctx.lineWidth = Math.max(1.6, H * 0.0042);
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(i * W * 0.027, 0, H * 0.018, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#11151b';
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.translate(cx + W * 0.205 + i * W * 0.012, by - H * 0.056 - i * H * 0.024);
        ctx.rotate(-0.5);
        roundedRect(ctx, -W * 0.046, -H * 0.012, W * 0.092, H * 0.024, 4);
        ctx.fill();
        ctx.restore();
      }
      const cowl = ctx.createLinearGradient(0, by - H * 0.06, 0, by + 4);
      cowl.addColorStop(0, 'rgba(8,10,14,0)');
      cowl.addColorStop(0.4, 'rgba(8,10,14,0.92)');
      cowl.addColorStop(1, '#04060a');
      ctx.fillStyle = cowl;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.47, by - H * 0.068);
      ctx.quadraticCurveTo(cx, by - H * 0.03, cx + W * 0.47, by - H * 0.068);
      ctx.lineTo(cx + W * 0.53, by + 8);
      ctx.lineTo(cx - W * 0.53, by + 8);
      ctx.closePath();
      ctx.fill();
      drawMirrors('#e3e6ea', '#f8f9fa', 0.09, 0.05, 0.082);
    } else if (this.engineId === 'ferrari') {
      const noseBaseY = by - H * 0.045;
      const wingY = by - H * 0.295;
      const tireTop = by - H * 0.255;
      const armColor = '#15181d';
      [-1, 1].forEach(side => {
        const wx = cx + side * W * 0.345;
        const inner = cx + side * W * 0.075;
        ctx.strokeStyle = armColor;
        ctx.lineWidth = Math.max(2, H * 0.007);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(inner, wingY + H * 0.085);
        ctx.lineTo(wx - side * W * 0.052, tireTop + H * 0.07);
        ctx.moveTo(inner, wingY + H * 0.14);
        ctx.lineTo(wx - side * W * 0.05, tireTop + H * 0.125);
        ctx.moveTo(inner, wingY + H * 0.07);
        ctx.lineTo(wx - side * W * 0.04, tireTop + H * 0.035);
        ctx.stroke();
      });
      ctx.save();
      const wingGrad = ctx.createLinearGradient(0, wingY - H * 0.02, 0, wingY + H * 0.04);
      wingGrad.addColorStop(0, '#f7f7f4');
      wingGrad.addColorStop(1, '#b8bcc2');
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundedRect(ctx, cx - W * 0.19, wingY + H * 0.012, W * 0.38, H * 0.04, 6);
      ctx.fill();
      ctx.fillStyle = wingGrad;
      roundedRect(ctx, cx - W * 0.185, wingY - H * 0.008, W * 0.37, H * 0.032, 7);
      ctx.fill();
      ctx.fillStyle = '#c4140d';
      const plateGrad = ctx.createLinearGradient(0, wingY - H * 0.03, 0, wingY + H * 0.045);
      plateGrad.addColorStop(0, '#ff3a2c');
      plateGrad.addColorStop(1, '#8d0806');
      ctx.fillStyle = plateGrad;
      [-1, 1].forEach(side => {
        roundedRect(ctx, cx + side * W * 0.185 - W * 0.02, wingY - H * 0.026, W * 0.04, H * 0.068, 5);
        ctx.fill();
      });
      ctx.fillStyle = '#e6e8ea';
      ctx.fillRect(cx - W * 0.012, wingY + H * 0.02, W * 0.024, H * 0.022);
      ctx.restore();
      const bodyGrad = ctx.createLinearGradient(0, wingY, 0, by);
      bodyGrad.addColorStop(0, '#ff4030');
      bodyGrad.addColorStop(0.35, '#e5160f');
      bodyGrad.addColorStop(0.8, '#a40b0a');
      bodyGrad.addColorStop(1, '#6d0506');
      poly(ctx, [cx - W * 0.105, by + 6, cx - W * 0.082, by - H * 0.16, cx - W * 0.04, by - H * 0.275, cx + W * 0.04, by - H * 0.275, cx + W * 0.082, by - H * 0.16, cx + W * 0.105, by + 6]);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.save();
      poly(ctx, [cx - W * 0.105, by + 6, cx - W * 0.082, by - H * 0.16, cx - W * 0.04, by - H * 0.275, cx + W * 0.04, by - H * 0.275, cx + W * 0.082, by - H * 0.16, cx + W * 0.105, by + 6]);
      ctx.clip();
      ctx.fillStyle = topGlow;
      ctx.fillRect(cx - W * 0.11, wingY, W * 0.22, H * 0.08);
      const crease = ctx.createLinearGradient(cx - W * 0.06, 0, cx + W * 0.06, 0);
      crease.addColorStop(0, 'rgba(40,4,4,0.5)');
      crease.addColorStop(0.35, 'rgba(255,150,130,0.16)');
      crease.addColorStop(0.62, 'rgba(255,255,255,0.05)');
      crease.addColorStop(1, 'rgba(40,4,4,0.55)');
      ctx.fillStyle = crease;
      ctx.fillRect(cx - W * 0.11, wingY, W * 0.22, H * 0.34);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(cx, by - H * 0.205, W * 0.022, H * 0.044, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16191e';
      ctx.font = `800 ${Math.round(H * 0.058)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', cx, by - H * 0.203);
      ctx.fillStyle = '#ffd21f';
      poly(ctx, [cx - W * 0.022, by - H * 0.135, cx + W * 0.022, by - H * 0.135, cx + W * 0.022, by - H * 0.095, cx, by - H * 0.075, cx - W * 0.022, by - H * 0.095]);
      ctx.fill();
      ctx.fillStyle = '#14161a';
      poly(ctx, [cx - W * 0.014, by - H * 0.122, cx + W * 0.014, by - H * 0.122, cx + W * 0.01, by - H * 0.098, cx - W * 0.008, by - H * 0.098]);
      ctx.fill();
      ctx.restore();
      [-1, 1].forEach(side => {
        const wx = cx + side * W * 0.345;
        const tw = W * 0.13;
        const th = H * 0.235;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        roundedRect(ctx, wx - tw / 2, tireTop + H * 0.012, tw, th, tw * 0.28);
        ctx.fill();
        const tireGrad = ctx.createLinearGradient(wx - tw / 2, 0, wx + tw / 2, 0);
        tireGrad.addColorStop(0, '#07080a');
        tireGrad.addColorStop(0.3, '#24272d');
        tireGrad.addColorStop(0.55, '#15171b');
        tireGrad.addColorStop(1, '#060708');
        ctx.fillStyle = tireGrad;
        roundedRect(ctx, wx - tw / 2, tireTop, tw, th, tw * 0.26);
        ctx.fill();
        const topLight = ctx.createLinearGradient(0, tireTop, 0, tireTop + H * 0.08);
        topLight.addColorStop(0, 'rgba(255,255,255,0.22)');
        topLight.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = topLight;
        roundedRect(ctx, wx - tw * 0.4, tireTop + H * 0.018, tw * 0.8, H * 0.07, tw * 0.2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx - tw * 0.3, tireTop + H * 0.11);
        ctx.quadraticCurveTo(wx, tireTop + H * 0.13, wx + tw * 0.3, tireTop + H * 0.11);
        ctx.stroke();
        ctx.restore();
      });
      ctx.save();
      const rimGrad = ctx.createLinearGradient(0, noseBaseY - H * 0.05, 0, by + 6);
      rimGrad.addColorStop(0, '#2a2d33');
      rimGrad.addColorStop(0.5, '#131519');
      rimGrad.addColorStop(1, '#050608');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.33, by - H * 0.02);
      ctx.quadraticCurveTo(cx, by - H * 0.118, cx + W * 0.33, by - H * 0.02);
      ctx.lineTo(cx + W * 0.38, by + 8);
      ctx.lineTo(cx - W * 0.38, by + 8);
      ctx.closePath();
      ctx.fill();
      const wheelW = W * 0.135;
      const wheelH = H * 0.052;
      const wheelY = by - H * 0.072;
      ctx.fillStyle = '#0d0f12';
      roundedRect(ctx, cx - wheelW / 2, wheelY, wheelW, wheelH, wheelH * 0.42);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      roundedRect(ctx, cx - wheelW / 2 + 2, wheelY + 2, wheelW - 4, wheelH - 4, wheelH * 0.4);
      ctx.stroke();
      const ledCount = 10;
      const revLevel = clamp((state.rpmNorm - 0.55) / 0.45, 0, 1);
      const lit = Math.round(revLevel * ledCount);
      const ledW = wheelW * 0.05;
      for (let i = 0; i < ledCount; i += 1) {
        const lx = cx - wheelW * 0.3 + (i / (ledCount - 1)) * wheelW * 0.6;
        const on = i < lit;
        const color = i < 3 ? '#2fe06b' : i < 7 ? '#ff4d3a' : '#4da3ff';
        ctx.fillStyle = on ? color : 'rgba(255,255,255,0.14)';
        roundedRect(ctx, lx - ledW / 2, wheelY + H * 0.008, ledW, H * 0.009, 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      const bodyGrad = ctx.createLinearGradient(0, by - H * 0.16, 0, by);
      bodyGrad.addColorStop(0, '#ff942e');
      bodyGrad.addColorStop(0.55, '#ea6a15');
      bodyGrad.addColorStop(1, '#a8410a');
      poly(ctx, [cx - W * 0.445, by + 6, cx - W * 0.3, by - H * 0.146, cx, by - H * 0.158, cx + W * 0.3, by - H * 0.146, cx + W * 0.445, by + 6]);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.save();
      poly(ctx, [cx - W * 0.445, by + 6, cx - W * 0.3, by - H * 0.146, cx, by - H * 0.158, cx + W * 0.3, by - H * 0.146, cx + W * 0.445, by + 6]);
      ctx.clip();
      ctx.fillStyle = topGlow;
      ctx.fillRect(cx - W * 0.46, by - H * 0.17, W * 0.92, H * 0.07);
      const greenGrad = ctx.createLinearGradient(cx - W * 0.3, by - H * 0.15, cx - W * 0.1, by);
      greenGrad.addColorStop(0, '#49e594');
      greenGrad.addColorStop(1, '#149a58');
      ctx.fillStyle = greenGrad;
      poly(ctx, [cx - W * 0.352, by, cx - W * 0.276, by - H * 0.15, cx - W * 0.135, by - H * 0.153, cx - W * 0.176, by]);
      ctx.fill();
      ctx.fillStyle = '#f5f2ea';
      poly(ctx, [cx - W * 0.172, by, cx - W * 0.132, by - H * 0.153, cx - W * 0.098, by - H * 0.154, cx - W * 0.132, by]);
      ctx.fill();
      ctx.fillStyle = greenGrad;
      poly(ctx, [cx + W * 0.282, by, cx + W * 0.246, by - H * 0.15, cx + W * 0.31, by - H * 0.145, cx + W * 0.378, by]);
      ctx.fill();
      const edgeShade = ctx.createLinearGradient(cx - W * 0.45, 0, cx + W * 0.45, 0);
      edgeShade.addColorStop(0, 'rgba(6,8,14,0.45)');
      edgeShade.addColorStop(0.13, 'rgba(6,8,14,0)');
      edgeShade.addColorStop(0.87, 'rgba(6,8,14,0)');
      edgeShade.addColorStop(1, 'rgba(6,8,14,0.45)');
      ctx.fillStyle = edgeShade;
      ctx.fillRect(cx - W * 0.47, by - H * 0.17, W * 0.94, H * 0.18);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#f7f4ec';
      ctx.beginPath();
      ctx.ellipse(cx + W * 0.038, by - H * 0.084, H * 0.037, H * 0.027, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14181d';
      ctx.font = `800 ${Math.round(H * 0.052)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('55', cx + W * 0.038, by - H * 0.081);
      ctx.restore();
      ctx.save();
      ctx.translate(cx - W * 0.215, by - H * 0.078);
      ctx.rotate(-0.14);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `800 ${Math.round(H * 0.03)}px Manrope, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('mazda', 0, 0);
      ctx.restore();
      ctx.fillStyle = '#161a20';
      poly(ctx, [cx - W * 0.045, by - H * 0.118, cx + W * 0.045, by - H * 0.118, cx + W * 0.03, by - H * 0.094, cx - W * 0.03, by - H * 0.094]);
      ctx.fill();
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(cx + side * W * 0.2, by - H * 0.122);
        ctx.rotate(side * 0.06);
        ctx.fillStyle = '#181c22';
        roundedRect(ctx, -W * 0.04, -H * 0.011, W * 0.08, H * 0.022, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        roundedRect(ctx, -W * 0.032, -H * 0.007, W * 0.064, H * 0.006, 3);
        ctx.fill();
        ctx.restore();
      });
      const cowl = ctx.createLinearGradient(0, by - H * 0.05, 0, by + 4);
      cowl.addColorStop(0, 'rgba(8,10,14,0)');
      cowl.addColorStop(0.42, 'rgba(8,10,14,0.92)');
      cowl.addColorStop(1, '#04060a');
      ctx.fillStyle = cowl;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.47, by - H * 0.058);
      ctx.quadraticCurveTo(cx, by - H * 0.024, cx + W * 0.47, by - H * 0.058);
      ctx.lineTo(cx + W * 0.54, by + 8);
      ctx.lineTo(cx - W * 0.54, by + 8);
      ctx.closePath();
      ctx.fill();
      const mw = W * 0.064;
      const mh = H * 0.038;
      [-1, 1].forEach(side => {
        const mx = cx + side * W * 0.438 - mw / 2;
        const my = by - H * 0.068;
        ctx.strokeStyle = 'rgba(8,10,14,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.5, my + mh * 0.7);
        ctx.lineTo(mx + mw * 0.5 - side * mw * 0.15, my + mh * 1.5);
        ctx.stroke();
        const g = ctx.createLinearGradient(0, my, 0, my + mh);
        g.addColorStop(0, '#ff9838');
        g.addColorStop(1, '#c24e0c');
        ctx.fillStyle = g;
        roundedRect(ctx, mx, my, mw, mh, mh * 0.44);
        ctx.fill();
      });
    }
  }

  render(dt, state) {
    const ctx = this.ctx;
    if (!ctx || !this.theme || !this.w || !this.h) return;
    const W = this.w;
    const H = this.h;
    const theme = this.theme;
    this.time += dt;
    this.shakeTime += dt;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const kmh = state.speedKmh;
    const speedNorm = clamp(kmh / 320, 0, 1.2);
    const rpmNorm = clamp(state.rpmNorm, 0, 1.1);
    const throttle = clamp(state.throttle, 0, 1);
    const t = this.time;
    const horizonY = H * 0.43;
    const curve = Math.sin(t * 0.06) * 0.0019 + Math.sin(t * 0.027 + 2.1) * 0.0011 + Math.sin(t * 0.013 + 4.2) * 0.0006;
    const camX = Math.sin(t * 0.42) * 0.1 + Math.sin(t * 0.73) * 0.06 + curve * 1.8;
    const focal = W * 0.68 * (1 - 0.1 * Math.min(1, speedNorm));
    const camH = 1.15;
    const roadHalf = 4.9;
    const project = (xw, z) => {
      const center = curve * z * z;
      return {
        x: W * 0.5 + (focal * (xw + center - camX)) / z,
        y: horizonY + (focal * camH) / z
      };
    };

    let shakeX = 0;
    let shakeY = 0;
    if (state.limiter) {
      shakeX = Math.sin(this.shakeTime * 173) * 1.2;
      shakeY = Math.cos(this.shakeTime * 211) * 1.1;
    } else if (state.wheelspin) {
      shakeX = Math.sin(this.shakeTime * 121) * 0.9 * Math.min(1, state.slip + 0.3);
      shakeY = Math.cos(this.shakeTime * 151) * 0.7;
    } else if (state.engineOn) {
      const vib = (1 - Math.min(1, rpmNorm)) * 0.5 + 0.2;
      shakeY = Math.sin(t * (state.rpm / 60) * Math.PI * 2) * vib * 0.45;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    this.drawSky(ctx, W, H, horizonY, theme);
    const ridgeShift = -camX * W * 0.035 + curve * W * 40 + Math.sin(t * 0.035) * W * 0.008;
    this.drawRidges(ctx, W, H, horizonY, theme, ridgeShift);

    const ground = ctx.createLinearGradient(0, horizonY, 0, H);
    ground.addColorStop(0, theme.ground[0]);
    ground.addColorStop(1, theme.ground[1]);
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY - 1, W, H - horizonY + 1);

    const zFar = 130;
    const zNear = 1.15;
    const steps = 34;
    const shoulderColor = theme.shoulder;
    const shouldersNear = ctx.createLinearGradient(0, horizonY, 0, H);
    shouldersNear.addColorStop(0, shoulderColor[0]);
    shouldersNear.addColorStop(1, shoulderColor[1]);
    ctx.fillStyle = shouldersNear;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const z = zNear * Math.pow(zFar / zNear, i / steps);
      const p = project(-(roadHalf + 1.35), z);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i -= 1) {
      const z = zNear * Math.pow(zFar / zNear, i / steps);
      const p = project(roadHalf + 1.35, z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();

    const roadGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    roadGrad.addColorStop(0, theme.road[0]);
    roadGrad.addColorStop(0.35, theme.road[0]);
    roadGrad.addColorStop(1, theme.road[1]);
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const z = zNear * Math.pow(zFar / zNear, i / steps);
      const p = project(-roadHalf, z);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i -= 1) {
      const z = zNear * Math.pow(zFar / zNear, i / steps);
      const p = project(roadHalf, z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();

    const travel = state.travel;
    ctx.fillStyle = `rgba(${theme.line},1)`;

    const lineSegment = (xw, halfWidth, z0, z1, alpha) => {
      const a = project(xw - halfWidth, z0);
      const b = project(xw + halfWidth, z0);
      const c = project(xw + halfWidth, z1);
      const d = project(xw - halfWidth, z1);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    };

    const edgeOffset = roadHalf - 0.32;
    for (let i = 0; i < 26; i += 1) {
      const z0 = zNear * Math.pow(zFar / zNear, i / 26);
      const z1 = zNear * Math.pow(zFar / zNear, (i + 1) / 26);
      const alpha = clamp(1.15 - (z0 + z1) / 190, 0.1, 0.95) * 0.85;
      lineSegment(-edgeOffset, 0.075, z0, z1, alpha);
      lineSegment(edgeOffset, 0.075, z0, z1, alpha);
    }

    const period = 9;
    const dashLen = 3.3;
    const offset = travel % period;
    for (let k = 0; k < 20; k += 1) {
      let z0 = k * period - offset + 1.2;
      let z1 = z0 + dashLen;
      if (z1 < zNear || z0 > zFar) continue;
      z0 = Math.max(z0, zNear);
      z1 = Math.min(z1, zFar);
      const alpha = clamp(1.15 - (z0 + z1) / 190, 0.1, 0.95) * 0.85;
      lineSegment(0, 0.085, z0, z1, alpha);
    }
    ctx.globalAlpha = 1;

    if (theme.neon) {
      for (let k = 0; k < 16; k += 1) {
        let z0 = k * 10 - (travel % 10) + 1.5;
        let z1 = z0 + 5.4;
        if (z1 < zNear || z0 > zFar) continue;
        z0 = Math.max(z0, zNear);
        z1 = Math.min(z1, zFar);
        const alpha = clamp(1.1 - (z0 + z1) / 170, 0.08, 0.85);
        [-1, 1].forEach(side => {
          const x = side * (roadHalf + 0.62);
          const base0 = project(x, z0);
          const base1 = project(x, z1);
          const h0 = (focal * 0.42) / z0;
          const h1 = (focal * 0.42) / z1;
          const color = k % 2 === 0 ? '255,122,47' : '63,224,138';
          ctx.fillStyle = `rgba(${color},${alpha})`;
          poly(ctx, [base0.x, base0.y, base1.x, base1.y, base1.x, base1.y - h1, base0.x, base0.y - h0]);
          ctx.fill();
        });
      }
    }

    if (theme.beam > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(0, horizonY + H * 0.02, 0, H);
      beam.addColorStop(0, 'rgba(255,225,170,0)');
      beam.addColorStop(0.4, `rgba(255,228,178,${0.09 * theme.beam})`);
      beam.addColorStop(1, `rgba(255,236,196,${0.2 * theme.beam})`);
      ctx.fillStyle = beam;
      const farX = project(0, 40).x;
      poly(ctx, [cx0(farX, W), horizonY + H * 0.035, cx1(farX, W), horizonY + H * 0.035, W * 0.5 + W * 0.66, H, W * 0.5 - W * 0.66, H]);
      ctx.fill();
      ctx.restore();
    }

    const fog = ctx.createLinearGradient(0, horizonY - H * 0.025, 0, horizonY + H * 0.14);
    fog.addColorStop(0, `rgba(${theme.fog},0)`);
    fog.addColorStop(0.22, `rgba(${theme.fog},0.82)`);
    fog.addColorStop(1, `rgba(${theme.fog},0)`);
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizonY - H * 0.025, W, H * 0.17);

    const postPeriod = 15;
    const postBase = 0.6;
    for (let k = 0; k < 9; k += 1) {
      const z = k * postPeriod - (travel % postPeriod) + postBase + 2;
      if (z < 1.3 || z > 120) continue;
      const fade = clamp(1.25 - z / 95, 0.15, 1);
      [-1, 1].forEach(side => {
        const p = project(side * (roadHalf + 1.85), z);
        const worldHeight = theme.lamp ? 6.4 : 1.05;
        const hPx = (focal * worldHeight) / z;
        const wPx = Math.max(1.2, (focal * (theme.lamp ? 0.1 : 0.13)) / z);
        ctx.globalAlpha = fade * (theme.lamp ? 0.85 : 0.95);
        ctx.fillStyle = theme.post;
        ctx.fillRect(p.x - wPx / 2, p.y - hPx, wPx, hPx);
        if (theme.lamp) {
          const lx = p.x - side * (focal * 0.55) / z;
          const ly = p.y - hPx;
          ctx.strokeStyle = theme.post;
          ctx.lineWidth = Math.max(1, wPx * 0.55);
          ctx.beginPath();
          ctx.moveTo(p.x, ly);
          ctx.lineTo(lx, ly);
          ctx.stroke();
          const glowR = Math.max(3, (focal * 1.3) / z);
          const glow = ctx.createRadialGradient(lx, ly + 2, 0, lx, ly + 2, glowR * 3.2);
          glow.addColorStop(0, `rgba(255,214,150,${0.75 * fade})`);
          glow.addColorStop(0.3, `rgba(255,190,110,${0.28 * fade})`);
          glow.addColorStop(1, 'rgba(255,180,100,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lx, ly + 2, glowR * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,240,214,${fade})`;
          ctx.beginPath();
          ctx.arc(lx, ly + 2, Math.max(1.4, glowR * 0.3), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const glowR = Math.max(1.5, (focal * 0.16) / z);
          ctx.fillStyle = theme.postGlow;
          ctx.beginPath();
          ctx.arc(p.x, p.y - hPx * 0.82, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    ctx.globalAlpha = 1;

    if (theme.sun) {
      const sunX = theme.sun.x * W;
      const glint = ctx.createLinearGradient(sunX, horizonY, sunX, H);
      glint.addColorStop(0, 'rgba(255,210,150,0.28)');
      glint.addColorStop(0.5, 'rgba(255,190,130,0.06)');
      glint.addColorStop(1, 'rgba(255,190,130,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glint;
      poly(ctx, [sunX - W * 0.02, horizonY + 2, sunX + W * 0.02, horizonY + 2, sunX + W * 0.2, H * 0.82, sunX - W * 0.2, H * 0.82]);
      ctx.fill();
      ctx.restore();
    }

    const bobAmp = state.engineOn ? ((1 - Math.min(1, rpmNorm)) * 1.7 + 0.45) * (state.starting ? 0 : 1) : 0;
    const bob = Math.sin(t * (state.rpm / 60) * Math.PI * 2 + 0.6) * bobAmp + (state.wheelspin ? Math.sin(this.shakeTime * 97) * 1.6 : 0) + (state.limiter ? Math.sin(this.shakeTime * 167) * 1.3 : 0);
    const roll = camX * W * 0.018 + curve * W * 0.05;
    const hoodLift = speedNorm * H * 0.004 + (state.engineOn && state.rpm > state.idleRpm * 1.08 ? (state.rpm / state.gaugeMax) * H * 0.005 : 0);
    this.drawHood(ctx, W, H, W * 0.5 + roll, H + bob + hoodLift, state);

    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, `rgba(0,0,0,${theme.vignette})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  }
}

function cx0(x, W) {
  return clamp(x, W * 0.26, W * 0.74) - W * 0.035;
}

function cx1(x, W) {
  return clamp(x, W * 0.26, W * 0.74) + W * 0.035;
}

global.RoadScene = RoadScene;
})(window);
