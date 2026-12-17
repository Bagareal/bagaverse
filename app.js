(() => {
  const body = document.body;
  body.classList.add('js', 'map');
  const D = JSON.parse(document.getElementById('data').textContent);
  const U = Object.assign({ close: 'Close', problem: 'The problem', why: 'Why I made it', try: 'Try it', source: 'Source' }, D.ui);
  const tools = D.tools, groups = D.groups;
  const stage = document.getElementById('stage'), cv = document.getElementById('cv');
  const ctx = cv.getContext('2d', { alpha: false });
  const labelsEl = document.getElementById('labels'), panel = document.getElementById('panel');
  const idxBtn = document.getElementById('idxbtn'), idxEl = document.getElementById('idx');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- noise ---------- */
  function hash2(x, y) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function hash3(x, y, z) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function vn3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
      l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hsv(h, s, v) {
    h = ((h % 1) + 1) % 1; const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    const m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; return [m[0] * 255, m[1] * 255, m[2] * 255];
  }

  /* ---------- world ---------- */
  const WORLD = { w: 740, h: 470 };
  const SPEC = {
    'scrubline':               { x: 170, y: 175, r: 19, type: 'redact', atm: [150, 150, 170], glow: '150,150,170', spin: .25 },
    'video-transcript':        { x: 335, y: 105, r: 16, type: 'ring', atm: [240, 200, 140], glow: '240,200,140', spin: .3 },
    'contact-email-finder':    { x: 255, y: 290, r: 12, type: 'comet', glow: '232,176,78' },
    'viewer-3d':               { x: 560, y: 330, r: 24, type: 'grid', atm: [120, 200, 255], glow: '90,170,240', spin: .22 },
    'step2glb':                { parent: 'viewer-3d', orbit: { r: 50, sp: .32, a0: 1.4, tilt: .5 }, r: 8, type: 'moon', atm: [200, 200, 210], glow: '200,200,210', spin: .5 },
    'wall-recolor':            { x: 735, y: 185, r: 18, type: 'rainbow', atm: [255, 200, 220], glow: '255,180,210', spin: .3 },
    'boinc-monitor-dashboard': { x: 815, y: 445, r: 20, type: 'lights', atm: [110, 170, 255], glow: '90,150,255', spin: .2 },
    'homie':                   { x: 640, y: 515, r: 13, type: 'house', atm: [210, 160, 120], glow: '210,160,120', spin: .1 },
    'asclepio':                { x: 925, y: 300, r: 11, type: 'pulsar', glow: '150,210,255' },
    'dreame-simple-app':       { x: 445, y: 485, r: 13, type: 'dust', atm: [220, 190, 150], glow: '220,190,150', spin: .35 },
    'myl7pro':                 { x: 300, y: 455, r: 15, type: 'ice', atm: [180, 220, 255], glow: '160,210,255', spin: .28 },
    'free-for-real':           { x: 905, y: 575, r: 13, type: 'checker', atm: [255, 190, 120], glow: '255,170,110', spin: .4 },
  };
  for (const k in SPEC) { const o = SPEC[k]; if (o.x) { o.x = Math.round(o.x * 1.6); o.y = Math.round(o.y * 1.6); } if (o.orbit) o.orbit.r = Math.round(o.orbit.r * 1.05); }
  const GCOL = ['232,176,78', '120,190,255', '150,220,160']; // constellation line colours

  const TEX = {
    redact(px, py, pz) {
      const f = py * 5.2 + .3, fr = f - Math.floor(f);
      if (fr < .3) return [8, 8, 10];
      const n = vn3(px * 3, py * 3, pz * 3) * 38; return [150 + n, 150 + n, 160 + n];
    },
    ring(px, py, pz) {
      const s = py * 7 + vn3(px * 2, py * 2, pz * 2) * 1.1, i = ((Math.floor(s) % 3) + 3) % 3;
      return [[214, 176, 118], [182, 136, 86], [230, 200, 148]][i];
    },
    grid(px, py, pz) {
      const a = Math.asin(py) * 8 / Math.PI, b = Math.atan2(px, pz) * 8 / Math.PI;
      const fa = Math.abs(a - Math.round(a)), fb = Math.abs(b - Math.round(b));
      return (fa < .09 || (fb < .09 && Math.abs(py) < .9)) ? [176, 230, 250] : [48, 82, 128];
    },
    moon(px, py, pz, t, lam, p) {
      const n = vn3(px * 3.2 + p.seed, py * 3.2, pz * 3.2), m = vn3(px * 8, py * 8, pz * 8); let v = 150 + m * 34; if (n < .34) v -= 58;
      const k = p.tint || [0, -4, -10]; return [v + k[0], v + k[1], v + k[2]];
    },
    rainbow(px, py, pz, t) {
      return hsv(py * .55 + vn3(px * 1.5, py * 1.5, pz * 1.5) * .35 + t * .1, .5, .94);
    },
    lights(px, py, pz, t, lam) {
      const land = vn3(px * 2.2 + 3, py * 2.2, pz * 2.2) > .5;
      if (land && lam < .2) { const h = hash3(Math.floor(px * 26), Math.floor(py * 26), Math.floor(pz * 26)); if (h > .86) return [255, 220 + h * 30 | 0, 130, 1]; }
      return land ? [78 + vn3(px * 6, py * 6, pz * 6) * 40, 120, 74] : [34, 70, 150];
    },
    house(px, py, pz, t, lam, p) { p.tint = [18, 0, -22]; return TEX.moon(px, py, pz, t, lam, p); },
    dust(px, py, pz) {
      const n = vn3(px * 2.4, py * 2.4, pz * 2.4), d = hash3(Math.floor(px * 20), Math.floor(py * 20), Math.floor(pz * 20)) > .9;
      return d ? [240, 232, 214] : [168 + n * 30, 146 + n * 26, 120 + n * 22];
    },
    ice(px, py, pz) {
      if (Math.abs(py) > .74) return [238, 246, 252];
      return vn3(px * 3, py * 5, pz * 3) > .6 ? [226, 238, 248] : [118, 168, 214];
    },
    checker(px, py, pz) {
      const a = Math.floor(Math.asin(py) * 4 / Math.PI + 4), b = Math.floor(Math.atan2(px, pz) * 4 / Math.PI + 8);
      return ((a + b) & 1) ? [206, 80, 96] : [244, 196, 90];
    },
  };

  /* ---------- planets ---------- */
  let P = 4, VW = 0, VH = 0, w = 0, h = 0, kScale = 1;
  const pl = tools.map((tool, i) => {
    const s = SPEC[tool.slug];
    const el = document.createElement('div'); el.className = 'lbl'; el.textContent = tool.name; labelsEl.appendChild(el);
    return Object.assign({ tool, slug: tool.slug, el, i, seed: (i * 7.3) % 6.28, x: s.x || 0, y: s.y || 0, spin: 1, atm: [0, 0, 0] }, s, { rBase: s.r });
  });
  const bySlug = Object.fromEntries(pl.map(p => [p.slug, p]));
  const gl = groups.map((g, gi) => {
        const mem = pl.filter(p => p.tool.group === g && !p.parent);
    return { g, gi, mem, cx: mem.reduce((a, p) => a + p.x, 0) / mem.length, cy: Math.min(...mem.map(p => p.y)) - 44, col: GCOL[gi % GCOL.length] };
  });

  // galaxy: every group is a spiral arm around a bright core; planets sit on the arms
  const GR = 800, WIND = 3.4, ARM = u => ({ r: GR * (.14 + .9 * u), a: WIND * u });
  // arc-length table so worlds on an arm are evenly spaced along it
  const AL = [0]; for (let i = 1; i <= 400; i++) { const u0 = (i - 1) / 400, u1 = i / 400, a = ARM(u0), b = ARM(u1); AL.push(AL[i - 1] + Math.hypot(b.r * Math.cos(b.a) - a.r * Math.cos(a.a), b.r * Math.sin(b.a) - a.r * Math.sin(a.a))); }
  const uAt = s => { let i = 0; while (i < 400 && AL[i + 1] < s) i++; return (i + (s - AL[i]) / ((AL[i + 1] - AL[i]) || 1)) / 400; };
  const rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const galObjs = [], core = { bx: 0, by: 0 }; galObjs.push(core);
  { // three arms with an even share of worlds each (4 / 4 / 3), neighbours in the same category stay on the same arm
    const all = pl.filter(p => !p.parent).sort((a, b) => groups.indexOf(a.tool.group) - groups.indexOf(b.tool.group)), cuts = [0, 4, 8, all.length];
    gl.forEach((g, i) => { g.mem = all.slice(cuts[i], cuts[i + 1]); g.mem.forEach(p => { p.col = g.col; }); });
  }
  gl.forEach(g => {
    const a0 = g.gi * 2.0944 + .35, n = g.mem.length;
    g.mem.forEach((p, k) => {
      const s0 = AL[400] * .26, u = uAt(s0 + (AL[400] * .97 - s0) * (k + .5) / n), c = ARM(u), th = a0 + c.a;
      p.x = Math.round(Math.cos(th) * c.r); p.y = Math.round(Math.sin(th) * c.r);
    });
    g.haze = []; g.dust = [];
    for (let i = 0; i <= 34; i++) { const u = i / 34, c = ARM(u), th = a0 + c.a, o = { bx: Math.cos(th) * c.r, by: Math.sin(th) * c.r, rad: 110 + u * 70 }; g.haze.push(o); galObjs.push(o); }
    for (let i = 0; i < 480; i++) {
      const u = rnd(), c = ARM(u), th = a0 + c.a, sp = (18 + u * 56) * gauss(), nx = -Math.sin(th), ny = Math.cos(th);
      const o = { bx: Math.cos(th) * c.r + nx * sp + gauss() * 8, by: Math.sin(th) * c.r + ny * sp + gauss() * 8, al: .3 + rnd() * .7, c: rnd() < .3 ? 1 : 0, big: rnd() < .06 }; g.dust.push(o); galObjs.push(o);
    }
  });
  const coreDust = Array.from({ length: 260 }, () => { const a = rnd() * 6.283, d = Math.abs(gauss()) * 130, o = { bx: Math.cos(a) * d, by: Math.sin(a) * d, al: .3 + rnd() * .7, c: rnd() < .5 ? 1 : 0 }; galObjs.push(o); return o; });
  const mini = document.getElementById('mini'), mctx = mini.getContext('2d');
  let pulse = null, pcx = 0, pcy = 0, mframe = 0;

  function sizeSprite(p, r) {
    p.r = r; let ext;
    if (p.type === 'ring') ext = Math.ceil(r * 1.85) + 2;
    else if (p.type === 'comet' || p.type === 'pulsar') ext = 32;
    else if (p.type === 'house') ext = r + 9;
    else if (p.type === 'dust') ext = Math.ceil(r * 1.5) + 8;
    else ext = r + 3;
    p.S = ext * 2; p.ext = ext;
    p.c = document.createElement('canvas'); p.c.width = p.c.height = p.S;
    p.cx2 = p.c.getContext('2d'); p.img = p.cx2.createImageData(p.S, p.S); p.fresh = false;
  }
  function targetR(p) { return Math.max(5, Math.round(p.rBase * kScale * .82 * Math.sqrt(clamp(z / zs, .3, 2.2)))); }
  function buildSprites() { kScale = VW < 220 ? .74 : 1; pl.forEach(p => sizeSprite(p, targetR(p))); }

  const LV = (() => { const x = -.55, y = -.45, z = .7, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();
  const MULT = [.2, .46, .78, 1.05];
  function setpx(p, x, y, r, g, b, a) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= p.S || y >= p.S) return;
    const i = (y * p.S + x) * 4, d = p.img.data; if (d[i + 3] > a) return;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }
  function sphere(p, t, tex) {
    const S = p.S, r = p.r, d = p.img.data, c = S / 2, a = t * p.spin * (p.sp2 || 1) + p.seed, ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const nx = (x + .5 - c) / r, ny = (y + .5 - c) / r, q = nx * nx + ny * ny; if (q > 1) continue;
      const nz = Math.sqrt(1 - q), lam = Math.max(0, nx * LV[0] + ny * LV[1] + nz * LV[2]);
      const col = tex(nx * ca + nz * sa, ny, -nx * sa + nz * ca, t, lam, p);
      let rr = col[0], gg = col[1], bb = col[2];
      if (!col[3]) {
        const lv = lam * 3.5 + (BAYER[((y & 3) << 2) | (x & 3)] / 16 - .5) * 1.1, m = MULT[lv < 0 ? 0 : lv > 3 ? 3 : lv | 0];
        rr *= m; gg *= m; bb *= m;
        if (nz < .4 && lam > .15) { const g = (.4 - nz) / .4 * .55 * Math.min(1, lam * 2); rr += p.atm[0] * g; gg += p.atm[1] * g; bb += p.atm[2] * g; }
      }
      const i = (y * S + x) * 4; d[i] = rr; d[i + 1] = gg; d[i + 2] = bb; d[i + 3] = 255;
    }
  }

  function renderSprite(p, t) {
    p.img.data.fill(0);
    const S = p.S, c = S / 2, r = p.r;
    if (p.type === 'pulsar') {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dd = Math.hypot(x + .5 - c, y + .5 - c); if (dd > 15) continue;
        const f = Math.pow(1 - dd / 15, 2) * .9; if (f > BAYER[((y & 3) << 2) | (x & 3)] / 16) setpx(p, x, y, 150, 210, 255, 200);
      }
      const ang = t * 1.3;
      for (const sg of [1, -1]) for (let k = 3; k < 31; k++) {
        const x = c + sg * Math.cos(ang) * k, y = c + sg * Math.sin(ang) * k * .8, al = (1 - k / 31) * 255;
        setpx(p, x, y, 190, 235, 255, al); if (k < 20) setpx(p, x + 1, y, 150, 210, 255, al * .6);
      }
      const rad = (t * 9) % 26 + 4;
      for (let k = 0; k < 120; k++) { const a2 = k / 120 * 6.283; setpx(p, c + Math.cos(a2) * rad, c + Math.sin(a2) * rad * .8, 150, 210, 255, (1 - rad / 30) * 150); }
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) setpx(p, c + x, c + y, 255, 255, 255, 255);
      return;
    }
    if (p.type === 'comet') {
      const hx = c + 11, hy = c - 6 + Math.sin(t * 1.2) * 1.5, fl = Math.floor(t * 9);
      for (let k = 0; k < 30; k++) {
        const sp = 1 + k * .22, f = 1 - k / 30;
        for (let o = -Math.floor(sp); o <= Math.floor(sp); o++) {
          const it = f * (1 - Math.abs(o) / (sp + 1)), th = hash3(k, o, fl) * .95;
          if (it > th * .75) { const mix = k / 30; setpx(p, hx - k * .95 + o * .3, hy + k * .42 + o * .9, 255 - mix * 23 | 0, 240 - mix * 64 | 0, 200 - mix * 122 | 0, 220 * f + 30); }
        }
      }
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q = x * x + y * y; if (q <= 14) setpx(p, hx + x, hy + y, q <= 4 ? 255 : 255, q <= 4 ? 250 : 224, q <= 4 ? 230 : 150, 255); }
      return;
    }
    sphere(p, t, TEX[p.type] || TEX.moon);
    if (p.type === 'ring') {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = x + .5 - c, dy = y + .5 - c, yy = dy + dx * .28, ex = dx / (r * 1.8), ey = yy / (r * .42), e = ex * ex + ey * ey;
        if (e > 1 || e < .5) continue;
        const behind = yy < 0, inside = dx * dx + dy * dy < r * r; if (behind && inside) continue;
        const band = Math.floor(e * 9) & 1; setpx(p, x, y, band ? 236 : 196, band ? 206 : 156, band ? 154 : 110, 255);
      }
    }
    if (p.type === 'house') {
      const x0 = Math.floor(c) - 3, y0 = Math.floor(c - r) - 5;
      const roof = [[3, 3], [2, 4], [1, 5], [0, 6]]; // [startX, endX] per row
      roof.forEach(([a, b], k) => { for (let x = a; x <= b; x++) setpx(p, x0 + x, y0 + k, 206, 92, 70, 255); });
      for (let y = 4; y <= 6; y++) for (let x = 1; x <= 5; x++) setpx(p, x0 + x, y0 + y, 232, 216, 182, 255);
      setpx(p, x0 + 3, y0 + 5, 70, 50, 40, 255); setpx(p, x0 + 3, y0 + 6, 70, 50, 40, 255);
      const on = (Math.floor(t * 1.5) & 1) === 0 || true; if (on) { setpx(p, x0 + 1, y0 + 5, 255, 220, 120, 255); setpx(p, x0 + 5, y0 + 5, 255, 220, 120, 255); }
    }
    if (p.type === 'dust') { // tiny robot orbiting
      const a = t * .9, x = c + Math.cos(a) * r * 1.5, y = c + Math.sin(a) * r * .55, behind = Math.sin(a) < 0;
      if (!(behind && Math.hypot(x - c, y - c) < r)) {
        const R = 4.3; // round robot vacuum seen from above: dark rim, light body, amber light, bumper
        for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) {
          const d = Math.hypot(k + .5, j + .5); if (d > R + .9) continue;
          if (d > R - .4) setpx(p, x + k, y + j, 52, 54, 64, 255);
          else if (d < 1.3) setpx(p, x + k, y + j, 255, 190, 70, 255);
          else setpx(p, x + k, y + j, j < 0 ? 238 : 200, j < 0 ? 240 : 204, j < 0 ? 246 : 214, 255);
        }
        setpx(p, x + 3, y - 2, 90, 200, 255, 255); setpx(p, x - 3, y + 2, 90, 200, 255, 255);
      }
    }
  }

  /* ---------- space background ---------- */
  const NBW = 1100, NBH = 700, nbc = document.createElement('canvas'); nbc.width = NBW / 2; nbc.height = NBH / 2;
  function makeNebula() {
    const W = nbc.width, H = nbc.height, g = nbc.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const fx = x / 70, fy = y / 70;
      const n = vn2(fx, fy) * .55 + vn2(fx * 2.1 + 9, fy * 2.1) * .3 + vn2(fx * 4.3, fy * 4.3 + 3) * .15;
      const m = vn2(fx * .6 + 40, fy * .6 + 7);
      const v = clamp((n - .38) * 2.2, 0, 1), dith = BAYER[((y & 3) << 2) | (x & 3)] / 16 - .5;
      const q = Math.round(clamp(v * 5 + dith * .9, 0, 5)) / 5, warm = clamp((m - .45) * 3, 0, 1);
      const i = (y * W + x) * 4;
      d[i] = 10 + q * (24 + warm * 52); d[i + 1] = 11 + q * (28 + warm * 22); d[i + 2] = 15 + q * (46 - warm * 26); d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const mkStars = (n, par, big) => Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), par, big, f: .5 + Math.random() * 2.5, p: Math.random() * 6.28, c: Math.random() < .12 ? 1 : Math.random() < .12 ? 2 : 0 }));
  const SL = [...mkStars(110, .06, 0), ...mkStars(60, .16, 0), ...mkStars(26, .38, 1)];
  const SC = ['#c8ccd9', '#e8b04e', '#9fc3ff'];
  const shoot = [];
  let nextShoot = 2;

  /* ---------- layout, camera, zoom ---------- */
  const cam = { x: 0, y: 0 }, camT = { x: 0, y: 0 }, fitCam = { x: 0, y: 0 }, BB = { x0: 0, y0: 0, x1: 1, y1: 1 };
  let zs = 1, z = 1, zT = 1, zf = 1, zMin = .5, zMax = 4, anchor = null, pinch = null;
  let selected = null, hovered = null, tm = 0, warp = (reduce || /nowarp/.test(location.search)) ? 0 : 1, last = 0, lastSpr = -1, drag = null, camX = 0, camY = 0, first = true;
  const ptrs = new Map();

  function regionDims() {
    const topR = w >= 900 ? 180 : 165, botR = 92;
    const mx = Math.max(...pl.map(p => (p.type === 'comet' || p.type === 'pulsar' ? 15 : p.rBase * (p.type === 'ring' ? 1.9 : 1.2)) * kScale * .82)) + 6;
    return { topR, botR, rw: w / P - 2 * mx, rh: (h - topR - botR) / P - 2 * mx * .8 - 10 };
  }
  function layout() {
    const portrait = VW < VH * .85;
    pl.forEach(p => { if (p.parent) return; if (p.bx === undefined) { p.bx = p.x; p.by = p.y; } p.x = portrait ? p.by : p.bx; p.y = portrait ? p.bx : p.by; });
    galObjs.forEach(o => { o.x = portrait ? o.by : o.bx; o.y = portrait ? o.bx : o.by; });
    const st = pl.filter(p => !p.parent);
    const ext = () => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      st.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
      pl.filter(p => p.parent).forEach(p => { const q = bySlug[p.parent], e = p.orbit.r; x0 = Math.min(x0, q.x - e); x1 = Math.max(x1, q.x + e); y0 = Math.min(y0, q.y - e); y1 = Math.max(y1, q.y + e); });
      return { x0, y0, x1, y1 };
    };
    // stretch the layout so it fills the screen shape, then zoom is uniform
    let b = ext();
    const R = regionDims(), A = R.rw / R.rh, B = (b.x1 - b.x0) / (b.y1 - b.y0);
    const ax = A > B ? Math.min(A / B, 2.4) : 1, ay = A < B ? Math.min(B / A, 2.4) : 1, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    st.concat(galObjs).forEach(p => { p.x = cx + (p.x - cx) * ax; p.y = cy + (p.y - cy) * ay; });
    b = ext(); BB.x0 = b.x0; BB.x1 = b.x1; BB.y0 = b.y0 - 14; BB.y1 = b.y1;
    gl.forEach(g => {
      g.top = g.mem.reduce((q, p) => p.y < q.y ? p : q); g.cx = g.top.x; g.cy = g.top.y;
      // shortest connections only (minimum spanning tree), so lines don't criss-cross
      g.edges = []; const inT = [g.mem[0]], rest = g.mem.slice(1);
      while (rest.length) {
        let bd = 1e9, bi = 0, bj = 0;
        inT.forEach((a2, i) => rest.forEach((b2, j) => { const d = Math.hypot(a2.x - b2.x, a2.y - b2.y); if (d < bd) { bd = d; bi = i; bj = j; } }));
        g.edges.push([inT[bi], rest[bj]]); inT.push(rest[bj]); rest.splice(bj, 1);
      }
    });
  }
  function computeFit() {
    const R = regionDims(), bw = BB.x1 - BB.x0, bh = BB.y1 - BB.y0;
    zf = Math.min(R.rw / bw, R.rh / bh); zMin = zf * .85;
    // start view: neighbours are far apart on screen (the rest is explored by zooming out / dragging)
    const st = pl.filter(p => !p.parent); let sum = 0;
    st.forEach(p => { let m = 1e9; st.forEach(q => { if (q !== p) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)); }); sum += m; });
    zs = clamp(Math.min(64, VW * .34) / (sum / st.length), zf * 1.15, zf * 6);
    zMax = zs * 4;
    fitCam.x = (BB.x0 + BB.x1) / 2; fitCam.y = (BB.y0 + BB.y1) / 2 - (R.topR - R.botR) / (2 * P * zf);
  }
  function clampCam(c, zz) {
    zz = zz || z;
    const r = (lo, hi, vis, cc) => { const mid = (lo + hi) / 2, sl = 60 / zz; return (hi - lo) <= vis ? clamp(cc, mid - sl - 20 / zz, mid + sl + 20 / zz) : clamp(cc, lo + vis / 2 - sl, hi - vis / 2 + sl); };
    c.x = r(BB.x0, BB.x1, VW / zz, c.x); c.y = r(BB.y0, BB.y1, VH / zz, c.y);
  }
  function resize() {
    w = innerWidth; h = innerHeight;
    P = w >= 3000 ? 5 : w >= 2200 ? 4 : 3;
    VW = Math.ceil(w / P); VH = Math.ceil(h / P);
    cv.width = VW; cv.height = VH; cv.style.width = VW * P + 'px'; cv.style.height = VH * P + 'px';
    ctx.imageSmoothingEnabled = false;
    const wasFit = first || (!selected && Math.abs(zT - zs) < 1e-3);
    kScale = VW < 220 ? .74 : 1; layout(); computeFit(); buildSprites();
    if (wasFit) { z = zT = zs; cam.x = camT.x = fitCam.x; cam.y = camT.y = fitCam.y; }
    else { zT = clamp(zT, zMin, zMax); z = clamp(z, zMin, zMax); clampCam(cam); clampCam(camT, zT); }
    first = false;
    if (selected) flyTo(bySlug[selected]);
  }
  addEventListener('resize', resize);

  const worldAt = (cx, cy) => ({ x: (cx / P - VW / 2) / z + camX, y: (cy / P - VH / 2) / z + camY });
  function pick(cx, cy) {
    const q = worldAt(cx, cy); let best = null, bd = 1e9;
    for (const p of pl) { const d = Math.hypot(p.x - q.x, p.y - q.y) * z, rr = Math.max(p.r, 10) + 6; if (d < rr && d < bd) { best = p; bd = d; } }
    return best;
  }
  function zoomBy(f, ax, ay) {
    const nz = clamp(zT * f, zMin, zMax); if (nz === zT) return;
    const q = worldAt(ax, ay); anchor = { wx: q.x, wy: q.y, sx: ax / P, sy: ay / P }; zT = nz;
  }
  function zoomFit() { anchor = null; zT = zf; camT.x = fitCam.x; camT.y = fitCam.y; }

  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    zoomBy(Math.exp(-dy * (e.ctrlKey ? .01 : .0018)), e.clientX, e.clientY);
  }, { passive: false });
  stage.addEventListener('dblclick', e => { if (!e.target.closest('button,a,#idx')) zoomBy(1.9, e.clientX, e.clientY); });
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a,#idx')) return;
    stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, q = worldAt(mx, my);
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z0: z, wx: q.x, wy: q.y }; drag = null;
    } else if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0, vx: 0, vy: 0 };
  });
  stage.addEventListener('pointermove', e => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], nz = clamp(pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, zMin, zMax);
      z = zT = nz; anchor = { wx: pinch.wx, wy: pinch.wy, sx: (a.x + b.x) / 2 / P, sy: (a.y + b.y) / 2 / P, hold: true }; return;
    }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.vx = drag.vx * .6 + (-dx / P / z) * .4; drag.vy = drag.vy * .6 + (-dy / P / z) * .4;
      cam.x -= dx / P / z; cam.y -= dy / P / z; clampCam(cam); camT.x = cam.x; camT.y = cam.y; anchor = null;
    } else if (e.pointerType === 'mouse') { const p = pick(e.clientX, e.clientY); hovered = p; stage.style.cursor = p ? 'pointer' : ''; }
  });
  function release(e) {
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) { pinch = null; if (anchor && anchor.hold) anchor = null; camT.x = cam.x; camT.y = cam.y; } return; }
    if (!drag) return;
    if (drag.moved < 6) { const p = pick(e.clientX, e.clientY); if (p) select(p.slug); else if (selected) select(null); }
    else { camT.x = cam.x + drag.vx * 9; camT.y = cam.y + drag.vy * 9; clampCam(camT, zT); }
    drag = null;
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
  stage.addEventListener('pointerleave', () => { hovered = null; });

  function flyTo(p) {
    const wide = w >= 900;
    const sx = wide ? (w - 440) / 2 / P : VW / 2, sy = wide ? VH / 2 : (h * .38) / 2 / P + 12 / P;
    anchor = null; zT = Math.max(zT, zs * 1.6);
    camT.x = p.x + (VW / 2 - sx) / zT; camT.y = p.y + (VH / 2 - sy) / zT; clampCam(camT, zT);
  }

  /* ---------- minimap ---------- */
  const MW = 132, MH = 84;
  function mpos(x, y) { const bw = BB.x1 - BB.x0, bh = BB.y1 - BB.y0, s = Math.min((MW - 14) / bw, (MH - 14) / bh); return [MW / 2 + (x - (BB.x0 + BB.x1) / 2) * s, MH / 2 + (y - (BB.y0 + BB.y1) / 2) * s, s]; }
  function drawMini() {
    if (!BB || BB.x1 <= BB.x0) return;
    mctx.clearRect(0, 0, MW, MH);
    for (const p of pl) { if (p.parent) continue; const [x, y] = mpos(p.x, p.y), c = p; mctx.fillStyle = p.slug === selected ? '#fff' : 'rgb(' + p.col + ')'; mctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
    const [x0, y0, s] = mpos(camX - VW / z / 2, camY - VH / z / 2);
    mctx.strokeStyle = '#e8b04e'; mctx.lineWidth = 1; mctx.strokeRect(Math.round(x0) + .5, Math.round(y0) + .5, Math.round(VW / z * s), Math.round(VH / z * s));
  }
  function miniGo(e) {
    const r = mini.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * MW, my = (e.clientY - r.top) / r.height * MH, [, , s] = mpos(0, 0);
    camT.x = (BB.x0 + BB.x1) / 2 + (mx - MW / 2) / s; camT.y = (BB.y0 + BB.y1) / 2 + (my - MH / 2) / s; clampCam(camT, zT); anchor = null;
  }
  let mdown = false;
  mini.addEventListener('pointerdown', e => { mdown = true; mini.setPointerCapture(e.pointerId); miniGo(e); e.stopPropagation(); });
  mini.addEventListener('pointermove', e => { if (mdown) miniGo(e); });
  mini.addEventListener('pointerup', () => { mdown = false; });

  /* ---------- drawing ---------- */
  let discs = [], lastRects = [];
  function line(x0, y0, x1, y1, step) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k <= n; k += 2) {
      const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
      let skip = false;
      for (const d of discs) if ((x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) < d.r * d.r) { skip = true; break; }
      if (!skip) for (const r of lastRects) if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) { skip = true; break; }
      if (!skip) ctx.fillRect(x, y, 1, 1);
    }
  }
  function bracket(sx, sy, rad, col, pul) {
    const d = rad + 4 + pul, l = 4; ctx.fillStyle = col;
    for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.fillRect(sx + ax * d - (ax > 0 ? l - 1 : 0), sy + ay * d, l, 1);
      ctx.fillRect(sx + ax * d, sy + ay * d - (ay > 0 ? l - 1 : 0), 1, l);
    }
  }
  function frame(ts) {
    const dt = Math.min((ts - last) / 1000, .05); last = ts;
    if (!reduce) tm += dt;
    if (warp > 0) warp = Math.max(0, warp - dt / 1.9);
    // zoom + camera easing
    if (Math.abs(zT - z) > 1e-4 && !pinch) z *= Math.pow(zT / z, Math.min(1, dt * 9));
    if (anchor) {
      cam.x = anchor.wx - (anchor.sx - VW / 2) / z; cam.y = anchor.wy - (anchor.sy - VH / 2) / z;
      if (!pinch && Math.abs(zT - z) < 1e-3) { z = zT; anchor = null; }
      clampCam(cam); camT.x = cam.x; camT.y = cam.y;
    } else if (!drag) { const k = Math.min(1, dt * (warp > 0 ? 2 : 5)); cam.x += (camT.x - cam.x) * k; cam.y += (camT.y - cam.y) * k; }
    if (selected && bySlug[selected].parent) flyTo(bySlug[selected]);
    const vx = (cam.x - pcx) * z, vy = (cam.y - pcy) * z; pcx = cam.x; pcy = cam.y; const spd = Math.hypot(vx, vy);
    camX = cam.x + (reduce ? 0 : Math.sin(tm * .25) * 1.5 / z); camY = cam.y + (reduce ? 0 : Math.cos(tm * .21) * 1.2 / z);
    const SX = x => Math.round((x - camX) * z + VW / 2), SY = y => Math.round((y - camY) * z + VH / 2);

    ctx.fillStyle = '#0a0b0f'; ctx.fillRect(0, 0, VW, VH);
    const ns = .8 + .2 * clamp(z / zf, 1, 4.5), nw = NBW * ns, nh = NBH * ns;
    ctx.drawImage(nbc, Math.round(VW / 2 - nw / 2 - (camX - (BB.x0 + BB.x1) / 2) * .2 * z), Math.round(VH / 2 - nh / 2 - (camY - (BB.y0 + BB.y1) / 2) * .2 * z), Math.round(nw), Math.round(nh));

    const w2 = warp * warp;
    for (const s of SL) {
      const x = ((s.x * VW - camX * z * s.par) % VW + VW) % VW, y = ((s.y * VH - camY * z * s.par) % VH + VH) % VH;
      const tw = reduce ? 1 : .55 + .45 * Math.sin(tm * s.f + s.p);
      ctx.globalAlpha = (s.big ? .95 : .35 + s.par * 2.2) * tw; ctx.fillStyle = SC[s.c];
      const len = 1 + Math.round(w2 * 70 * (.3 + s.par * 2)); ctx.fillRect(Math.round(x), Math.round(y), len, 1);
      if (spd > 1.2 && !reduce && warp === 0 && s.par > .01) { const n = Math.min(22, Math.round(spd * s.par * 14)), ux = vx / spd, uy = vy / spd; for (let k = 1; k <= n; k++) { ctx.globalAlpha = (1 - k / n) * .5; ctx.fillRect(Math.round(x + ux * k), Math.round(y + uy * k), 1, 1); } }
      if (s.big) { ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); }
    }
    ctx.globalAlpha = 1;
    if (!reduce && warp === 0) {
      nextShoot -= dt; if (nextShoot <= 0) { nextShoot = 3 + Math.random() * 5; shoot.push({ x: Math.random() * VW * .8, y: Math.random() * VH * .4, vx: 70 + Math.random() * 40, vy: 28 + Math.random() * 14, l: 0 }); }
      for (let i = shoot.length - 1; i >= 0; i--) {
        const s = shoot[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.l += dt;
        for (let j = 0; j < 9; j++) { ctx.globalAlpha = (1 - j / 9) * Math.max(0, 1 - s.l / .9); ctx.fillStyle = j ? '#e8b04e' : '#fff'; ctx.fillRect(Math.round(s.x - s.vx * j * .012), Math.round(s.y - s.vy * j * .012), 1, 1); }
        if (s.l > .9) shoot.splice(i, 1);
      }
      ctx.globalAlpha = 1;
    }

    for (const p of pl) if (p.parent) {
      const par = bySlug[p.parent], o = p.orbit, a = o.a0 + tm * o.sp;
      const orr = Math.max(o.r, (par.r + p.r + 3) / o.tilt); p.x = par.x + Math.cos(a) * orr; p.y = par.y + Math.sin(a) * orr * o.tilt; p.behind = Math.sin(a) < 0;
    }
    discs = pl.map(p => ({ x: SX(p.x), y: SY(p.y), r: (p.type === 'ring' ? p.r * 1.9 : p.r) * 1.35 + 3 }));
    const hs = z / zs, onScr = (sx, sy, m) => sx > -m && sx < VW + m && sy > -m && sy < VH + m;
    gl.forEach(g => {
      for (const o of g.haze) {
        const sx = SX(o.x), sy = SY(o.y), hr = Math.min(o.rad * hs, VW * .3); if (!onScr(sx, sy, hr)) continue;
        const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, hr); gr.addColorStop(0, 'rgba(' + g.col + ',.035)'); gr.addColorStop(1, 'rgba(' + g.col + ',0)'); ctx.fillStyle = gr; ctx.fillRect(sx - hr, sy - hr, hr * 2, hr * 2);
      }
    });
    { const sx = SX(core.x), sy = SY(core.y), hr = 260 * hs;
      if (onScr(sx, sy, hr)) {
        let gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, hr); gr.addColorStop(0, 'rgba(255,226,170,.22)'); gr.addColorStop(.35, 'rgba(232,176,78,.07)'); gr.addColorStop(1, 'rgba(232,176,78,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - hr, sy - hr, hr * 2, hr * 2);
      } }
    const dustAll = coreDust.concat(...gl.map(g => g.dust));
    for (const o of dustAll) { const sx = SX(o.x), sy = SY(o.y); if (!onScr(sx, sy, 2)) continue; ctx.globalAlpha = o.al * (.7 + .3 * Math.sin(tm * 1.3 + o.bx)); ctx.fillStyle = o.c ? '#e8b04e' : '#c8ccd9'; ctx.fillRect(sx, sy, o.big ? 2 : 1, o.big ? 2 : 1); }
    ctx.globalAlpha = 1;
    gl.forEach(g => {
      ctx.fillStyle = 'rgba(' + g.col + ',.35)';

    });

    const refresh = ts - lastSpr > 66; if (refresh) lastSpr = ts;
    const order = pl.slice().sort((a, b) => (a.behind ? -1 : 0) - (b.behind ? -1 : 0));
    for (const p of order) {
      const tr = targetR(p); if (tr !== p.r) sizeSprite(p, tr);
      const sx = SX(p.x), sy = SY(p.y), vis = sx > -p.ext - 30 && sx < VW + p.ext + 30 && sy > -p.ext - 30 && sy < VH + p.ext + 30;
      p.sx = sx; p.sy = sy; p.vis = vis; if (!vis) continue;
      if (refresh || !p.fresh) { renderSprite(p, tm); p.cx2.putImageData(p.img, 0, 0); p.fresh = true; }
      for (const [m, al] of [[2.1, .035], [1.65, .05], [1.3, .07]]) { ctx.fillStyle = 'rgba(' + p.glow + ',' + al + ')'; ctx.beginPath(); ctx.arc(sx, sy, p.r * m + 2, 0, 6.283); ctx.fill(); }
      ctx.drawImage(p.c, sx - p.ext, sy - p.ext);
      const on = p.slug === selected;
      if (on) bracket(sx, sy, p.r, '#e8b04e', (Math.floor(tm * 3) & 1)); else if (p === hovered) bracket(sx, sy, p.r, '#e8e6e1', 0);
    }

    if (pulse) {
      pulse.t += dt; const k = pulse.t / .9;
      if (k >= 1) pulse = null; else {
        const rr = pulse.p.r * (1.3 + k * 3.2) + 4, sx = SX(pulse.p.x), sy = SY(pulse.p.y); ctx.fillStyle = '#e8b04e'; ctx.globalAlpha = (1 - k) * .9;
        for (let a = 0; a < 6.283; a += 1 / rr) ctx.fillRect(Math.round(sx + Math.cos(a) * rr), Math.round(sy + Math.sin(a) * rr * .8), 1, 1);
        ctx.globalAlpha = 1;
      }
    }
    if (++mframe % 3 === 0) drawMini();

    const fade = warp < .25, near = z > zs * 1.5, labelsAll = w >= 560 || near;
    // labels: greedy placement, never over another label or planet
    const placed = [], cand = pl.filter(p => p.vis).sort((a, b) => ((b.slug === selected || b === hovered) ? 1e3 : b.parent ? 500 : b.rBase) - ((a.slug === selected || a === hovered) ? 1e3 : a.parent ? 500 : a.rBase));
    for (const p of pl) { p.show = false; }
    for (const p of cand) {
      const hot = p.slug === selected || p === hovered || !!p.parent;
      if (!p.lw) p.lw = p.el.offsetWidth || 90;
      const rr = p.type === 'comet' || p.type === 'pulsar' ? 14 : p.r + (p.type === 'house' ? 6 : 0);
      const lx = p.parent ? (p.sx + p.r + 4) * P : p.sx * P - p.lw / 2, ly = p.parent ? (p.sy - 4) * P : (p.sy + rr + 5) * P;
      p.lx = lx; p.ly = ly;
      if (!fade || !(labelsAll || hot)) continue;
      const r = { x: lx - 6, y: ly - 2, w: p.lw + 12, h: 26 };
      let bad = false;
      if (!hot) {
        for (const o of placed) if (r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y) { bad = true; break; }
        if (!bad) for (const q of pl) {
          if (q === p || !q.vis) continue;
          const cx = clamp(q.sx * P, r.x, r.x + r.w), cy = clamp(q.sy * P, r.y, r.y + r.h), rad = q.r * P * 1.05;
          if ((cx - q.sx * P) ** 2 + (cy - q.sy * P) ** 2 < rad * rad) { bad = true; break; }
        }
      }
      if (!bad) { p.show = true; placed.push(r); }
    }
    lastRects = placed.map(r => ({ x: r.x / P, y: r.y / P, w: r.w / P, h: r.h / P }));
    for (const p of pl) {
      const hot = p.slug === selected || p === hovered;
      p.el.classList.toggle('in', p.show); p.el.classList.toggle('hot', hot);
      if (p.vis) p.el.style.transform = 'translate(' + Math.round(p.lx) + 'px,' + Math.round(p.ly) + 'px)';
    }
    requestAnimationFrame(frame);
  }

  /* ---------- panel / index / toggle / zoom buttons ---------- */
  function render(tl) {
    panel.innerHTML =
      '<button class="x" type="button" aria-label="' + esc(U.close) + '">✕</button>' +
      '<p class="g">' + esc(tl.group) + '</p><h2>' + esc(tl.name) + '</h2>' +
      '<div class="tags">' + tl.platform.split('·').map(s => '<span>' + esc(s.trim()) + '</span>').join('') + '</div>' +
      '<p class="sum">' + esc(tl.summary) + '</p>' +
      '<h4>' + esc(U.problem) + '</h4><p class="t">' + esc(tl.problem) + '</p>' +
      '<h4>' + esc(U.why) + '</h4><p class="t">' + tl.why + '</p>' +
      '<div class="links">' + (tl.live ? '<a class="btn live" href="' + tl.live + '">' + esc(U.try) + ' ↗</a>' : '') + '<a class="btn" href="' + tl.repo + '">' + esc(U.source) + ' ↗</a></div>';
    panel.querySelector('.x').addEventListener('click', () => select(null));
  }
  function select(slug) {
    selected = slug; setIdx(false);
    body.classList.toggle('open', !!slug); panel.setAttribute('aria-hidden', slug ? 'false' : 'true');
    if (slug) { const p = bySlug[slug]; render(p.tool); panel.scrollTop = 0; flyTo(p); pulse = { p, t: 0 }; history.replaceState(null, '', '#' + slug); }
    else history.replaceState(null, '', location.pathname);
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!idxEl.hidden) setIdx(false); else if (selected) select(null); }
    else if (e.key === '+' || e.key === '=') zoomBy(1.4, w / 2, h / 2);
    else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.4, w / 2, h / 2);
    else if (e.key === '0') zoomFit();
  });
  function setIdx(open) { idxEl.hidden = !open; idxBtn.setAttribute('aria-expanded', String(open)); }
  idxBtn.addEventListener('click', () => setIdx(idxEl.hidden));
  document.getElementById('zin').addEventListener('click', () => zoomBy(1.5, w / 2, h / 2));
  document.getElementById('zout').addEventListener('click', () => zoomBy(1 / 1.5, w / 2, h / 2));
  document.getElementById('zfit').addEventListener('click', () => { if (selected) select(null); zoomFit(); });
  groups.forEach(g => {
    const hd = document.createElement('div'); hd.className = 'gh'; hd.textContent = g; idxEl.appendChild(hd);
    tools.filter(t => t.group === g).forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.name; b.addEventListener('click', () => select(t.slug)); idxEl.appendChild(b); });
  });

  const moved = () => body.classList.add('moved');
  stage.addEventListener('pointerdown', moved, { once: true }); stage.addEventListener('wheel', moved, { once: true }); setTimeout(moved, 9000);
  makeNebula(); resize();
  if (/[?&]fit/.test(location.search)) setTimeout(() => document.getElementById('zfit').click(), 300);
  const hash = location.hash.slice(1);
  if (hash && bySlug[hash]) { select(hash); cam.x = camT.x; cam.y = camT.y; z = zT; warp = 0; }
  requestAnimationFrame(ts => { last = ts; frame(ts); });
})();
