const MAX_PARTICLES = 900;

const PALETTES = {
  gold: ['#ffe7a8', '#ffbd59', '#ff8f70', '#fff7dc', '#9de2ff'],
  crimson: ['#ffcf87', '#ff6b7a', '#ff9b6a', '#fff0d6', '#ff4d6d'],
  aurora: ['#8cf5e5', '#67d4ff', '#c7a4ff', '#eafffb', '#ffd98a'],
};

const SKY_GRADIENTS = {
  gold: ['#040713', '#0c1430', '#1a2548'],
  crimson: ['#12050c', '#290d1a', '#461628'],
  aurora: ['#040d18', '#0a2239', '#143c5d'],
};

export class FireworksEngine {
  constructor(canvas, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sound = sound;
    this.width = 390;
    this.height = 844;
    this.dpr = 1;
    this.theme = 'gold';
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.paused = false;
    this.rafId = 0;
    this.lastFrame = 0;
    this.autoTimer = 0;
    this.autoInterval = 1.45;
    this.celebrating = false;

    this.stars = [];
    this.snowflakes = [];
    this.rockets = [];
    this.particles = [];
    this.horizonBuildings = [];

    this.resize();
    this.#initBackdrop();
  }

  setTheme(theme) {
    this.theme = PALETTES[theme] ? theme : 'gold';
  }

  setCelebrating(active) {
    this.celebrating = Boolean(active);
    this.autoInterval = this.celebrating ? 0.72 : 1.45;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastFrame = performance.now();
      this.#schedule();
    } else if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(window.innerWidth, 320);
    this.height = Math.max(window.innerHeight, 480);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.#initBackdrop();
    this.#drawStaticBackdrop();
  }

  start() {
    this.lastFrame = performance.now();
    this.#schedule();
  }

  launchRandom(targetX, targetY) {
    const palette = PALETTES[this.theme];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const tx = targetX ?? this.width * (0.18 + Math.random() * 0.64);
    const ty = targetY ?? this.height * (0.15 + Math.random() * 0.34);

    if (this.reducedMotion) {
      this.#burstCircle(tx, ty, color, 28, 1);
      return;
    }

    const startX = tx + (Math.random() - 0.5) * 80;
    this.rockets.push({
      x: Math.max(24, Math.min(this.width - 24, startX)),
      y: this.height - 20,
      tx,
      ty,
      color,
      progress: 0,
      duration: 0.45 + Math.random() * 0.2,
      kind: Math.random() < 0.2 ? 'heart' : 'peony',
      trail: [],
    });
    this.sound?.playLaunch();
  }

  launchTextFirework(text, { yRatio = 0.27, accentColor = null } = {}) {
    const clean = String(text ?? '').trim();
    if (!clean) return;
    const palette = PALETTES[this.theme];
    const color = accentColor || palette[0];
    const cx = this.width * 0.5;
    const cy = this.height * yRatio;

    const points = this.#sampleTextPoints(clean);
    if (points.length === 0) {
      this.#burstCircle(cx, cy, color, 56, 1.2);
      return;
    }

    if (this.reducedMotion) {
      this.#spawnTextParticles(points, cx, cy, color, true);
      return;
    }

    this.rockets.push({
      x: cx,
      y: this.height - 24,
      tx: cx,
      ty: cy,
      color,
      progress: 0,
      duration: 0.42,
      kind: 'text',
      textPoints: points,
      trail: [],
    });
    this.sound?.playLaunch();
  }

  launchFinaleVolley(friendName) {
    this.launchTextFirework('2027', { yRatio: 0.22, accentColor: '#ffe7a8' });
    setTimeout(() => {
      this.launchTextFirework(friendName, { yRatio: 0.34, accentColor: '#ff9b85' });
    }, 520);
    [0.2, 0.4, 0.6, 0.8].forEach((xr, idx) => {
      setTimeout(() => {
        this.launchRandom(this.width * xr, this.height * (0.16 + (idx % 2) * 0.14));
      }, 240 + idx * 200);
    });
  }

  #schedule() {
    if (this.paused || this.rafId) return;
    this.rafId = requestAnimationFrame((now) => {
      this.rafId = 0;
      this.#tick(now);
      if (!this.paused) this.#schedule();
    });
  }

  #tick(now) {
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;

    if (!this.reducedMotion) {
      this.autoTimer += dt;
      if (this.autoTimer >= this.autoInterval) {
        this.autoTimer = 0;
        this.launchRandom();
      }
    }

    this.#drawBackground(now);
    this.#updateAndDrawRockets(dt);
    this.#updateAndDrawParticles(dt);
    this.#drawHorizon();
  }

  #initBackdrop() {
    const starCount = Math.min(80, Math.floor((this.width * this.height) / 5500));
    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height * 0.72,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.8,
    }));

    const snowCount = this.reducedMotion ? 16 : 36;
    this.snowflakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.9 + Math.random() * 1.8,
      vy: 14 + Math.random() * 24,
      drift: Math.random() * Math.PI * 2,
    }));

    this.horizonBuildings = [];
    let x = -8;
    while (x < this.width + 20) {
      const w = 22 + Math.random() * 34;
      const h = 24 + Math.random() * 54;
      const windows = [];
      for (let wy = 8; wy < h - 10; wy += 12) {
        for (let wx = 5; wx < w - 8; wx += 9) {
          if (Math.random() < 0.34) {
            windows.push({ wx, wy });
          }
        }
      }
      this.horizonBuildings.push({ x, w, h, windows });
      x += w + 2;
    }
  }

  #drawStaticBackdrop() {
    this.#drawBackground(performance.now());
    this.#drawHorizon();
  }

  #drawBackground(now) {
    const [c0, c1, c2] = SKY_GRADIENTS[this.theme];
    const grad = this.ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, c0);
    grad.addColorStop(0.62, c1);
    grad.addColorStop(1, c2);
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    const t = now / 1000;
    for (const s of this.stars) {
      const alpha = this.reducedMotion
        ? 0.55
        : 0.32 + 0.52 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      this.ctx.fillStyle = `rgba(255, 248, 224, ${alpha.toFixed(3)})`;
      this.ctx.beginPath();
      this.ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    for (const f of this.snowflakes) {
      if (!this.reducedMotion) {
        f.y += f.vy * 0.016;
        f.x += Math.sin(t + f.drift) * 0.25;
        if (f.y > this.height) {
          f.y = -6;
          f.x = Math.random() * this.width;
        }
      }
      this.ctx.beginPath();
      this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  #drawHorizon() {
    this.ctx.globalCompositeOperation = 'source-over';
    const baseY = this.height;
    this.ctx.fillStyle = '#070b18';
    for (const b of this.horizonBuildings) {
      this.ctx.fillRect(b.x, baseY - b.h, b.w, b.h);
      this.ctx.fillStyle = 'rgba(255, 214, 132, 0.42)';
      for (const win of b.windows) {
        this.ctx.fillRect(b.x + win.wx, baseY - b.h + win.wy, 3, 5);
      }
      this.ctx.fillStyle = '#070b18';
    }
  }

  #updateAndDrawRockets(dt) {
    this.ctx.globalCompositeOperation = 'lighter';
    for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
      const r = this.rockets[i];
      r.progress += dt / r.duration;
      const ease = 1 - Math.pow(1 - Math.min(r.progress, 1), 2.2);
      const nx = r.x + (r.tx - r.x) * ease;
      const ny = r.y + (r.ty - r.y) * ease;
      r.trail.push({ x: nx, y: ny });
      if (r.trail.length > 7) r.trail.shift();

      this.ctx.strokeStyle = r.color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      for (let j = 0; j < r.trail.length; j += 1) {
        const pt = r.trail[j];
        if (j === 0) this.ctx.moveTo(pt.x, pt.y);
        else this.ctx.lineTo(pt.x, pt.y);
      }
      this.ctx.stroke();

      if (r.progress >= 1) {
        if (r.kind === 'text') {
          this.#spawnTextParticles(r.textPoints, r.tx, r.ty, r.color, false);
          this.sound?.playBurst(1.3);
        } else if (r.kind === 'heart') {
          this.#burstHeart(r.tx, r.ty, r.color);
          this.sound?.playBurst(1.1);
        } else {
          this.#burstCircle(r.tx, r.ty, r.color, 54, 1);
          this.sound?.playBurst(0.95);
        }
        this.rockets.splice(i, 1);
      }
    }
  }

  #updateAndDrawParticles(dt) {
    this.ctx.globalCompositeOperation = 'lighter';
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.targetX !== undefined) {
        p.x += (p.targetX - p.x) * Math.min(1, dt * 7.5);
        p.y += (p.targetY - p.y) * Math.min(1, dt * 7.5);
        if (p.age > p.life * 0.62) {
          p.targetY += dt * 16;
        }
      } else {
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      const ratio = 1 - p.age / p.life;
      const alpha = Math.max(0, Math.min(1, ratio * 1.15));
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * ratio), 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  #pushParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  #burstCircle(x, y, primaryColor, count, scale) {
    const palette = PALETTES[this.theme];
    const secondary = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = (65 + Math.random() * 145) * scale;
      this.#pushParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.962,
        gravity: 62,
        age: 0,
        life: 0.95 + Math.random() * 0.75,
        size: 1.6 + Math.random() * 1.7,
        color: i % 3 === 0 ? secondary : primaryColor,
      });
    }
  }

  #burstHeart(x, y, color) {
    const count = 48;
    for (let i = 0; i < count; i += 1) {
      const t = (Math.PI * 2 * i) / count;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      this.#pushParticle({
        x,
        y,
        vx: hx * 7.2,
        vy: hy * 7.2,
        drag: 0.958,
        gravity: 48,
        age: 0,
        life: 1.35 + Math.random() * 0.45,
        size: 2.1,
        color,
      });
    }
  }

  #sampleTextPoints(text) {
    const off = document.createElement('canvas');
    const maxWidth = Math.min(this.width - 36, 360);
    const fontSize = text.length <= 4 ? 72 : text.length <= 8 ? 50 : 36;
    off.width = Math.max(240, Math.floor(maxWidth));
    off.height = 120;

    const octx = off.getContext('2d');
    if (!octx) return [];
    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `700 ${fontSize}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
    octx.fillText(text, off.width / 2, off.height / 2, off.width - 16);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    const step = 3;
    const pts = [];
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        if (img[(y * off.width + x) * 4 + 3] > 140) {
          pts.push({ dx: x - off.width / 2, dy: y - off.height / 2 });
        }
      }
    }

    if (pts.length > 380) {
      const stride = pts.length / 380;
      const sampled = [];
      for (let i = 0; i < 380; i += 1) {
        sampled.push(pts[Math.floor(i * stride)]);
      }
      return sampled;
    }
    return pts;
  }

  #spawnTextParticles(points, cx, cy, primaryColor, instant) {
    const palette = PALETTES[this.theme];
    const altColor = palette[1] || primaryColor;
    for (let i = 0; i < points.length; i += 1) {
      const pt = points[i];
      this.#pushParticle({
        x: instant ? cx + pt.dx : cx + (Math.random() - 0.5) * 14,
        y: instant ? cy + pt.dy : cy + (Math.random() - 0.5) * 14,
        targetX: cx + pt.dx,
        targetY: cy + pt.dy,
        vx: 0,
        vy: 0,
        drag: 0.98,
        gravity: 0,
        age: 0,
        life: 2.6 + Math.random() * 0.55,
        size: 1.85,
        color: i % 5 === 0 ? altColor : primaryColor,
      });
    }
  }
}
