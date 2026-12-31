const MAX_PARTICLES = 1200;
const SHELL_KINDS = ['peony', 'willow', 'ring', 'twin', 'crackle', 'snowflake', 'heart'];

const PALETTES = {
  gold: ['#ffe7a8', '#ffbd59', '#ff8f70', '#fff7dc', '#9de2ff'],
  crimson: ['#ffcf87', '#ff6b7a', '#ff9b6a', '#fff0d6', '#ff4d6d'],
  aurora: ['#8cf5e5', '#67d4ff', '#c7a4ff', '#eafffb', '#ffd98a'],
  sakura: ['#ffb7d5', '#ffe0ec', '#ffd39b', '#ff85b3', '#fff4fa'],
};

const SKY_GRADIENTS = {
  gold: ['#040713', '#0b1330', '#1a274d'],
  crimson: ['#12040b', '#2b0c1b', '#49172b'],
  aurora: ['#030c18', '#0a223b', '#144061'],
  sakura: ['#14091b', '#2a1338', '#4a1f4c'],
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
    this.autoInterval = 1.35;
    this.celebrating = false;

    this.stars = [];
    this.snowflakes = [];
    this.rockets = [];
    this.particles = [];
    this.lanterns = [];
    this.skyFlashes = [];
    this.horizonBuildings = [];

    this.resize();
    this.#initBackdrop();
  }

  setTheme(theme) {
    this.theme = PALETTES[theme] ? theme : 'gold';
  }

  setCelebrating(active) {
    this.celebrating = Boolean(active);
    this.autoInterval = this.celebrating ? 0.85 : 1.35;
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

  launchRandom(targetX, targetY, forcedKind = null) {
    const palette = PALETTES[this.theme];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const tx = targetX ?? this.width * (0.16 + Math.random() * 0.68);
    const ty = targetY ?? this.height * (0.14 + Math.random() * 0.34);
    const kind = forcedKind || SHELL_KINDS[Math.floor(Math.random() * SHELL_KINDS.length)];

    if (this.reducedMotion) {
      this.#explodeShell(tx, ty, color, kind, 0.7);
      return;
    }

    const startX = tx + (Math.random() - 0.5) * 90;
    this.rockets.push({
      x: Math.max(24, Math.min(this.width - 24, startX)),
      y: this.#horizonY() + 6,
      tx,
      ty,
      color,
      progress: 0,
      duration: 0.44 + Math.random() * 0.22,
      kind,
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

    const points = this.#sampleHexTextPoints(clean);
    if (points.length === 0) {
      this.#explodeShell(cx, cy, color, 'peony', 1.15);
      return;
    }

    if (this.reducedMotion) {
      this.#spawnTextParticles(points, cx, cy, color, true);
      return;
    }

    this.rockets.push({
      x: cx,
      y: this.#horizonY() + 6,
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

  launchGrandSalvo(friendName) {
    this.launchTextFirework(friendName, { yRatio: 0.26 });
    const sequence = [
      { xr: 0.2, yr: 0.2, kind: 'willow', delay: 180 },
      { xr: 0.8, yr: 0.22, kind: 'snowflake', delay: 340 },
      { xr: 0.34, yr: 0.36, kind: 'heart', delay: 520 },
      { xr: 0.68, yr: 0.34, kind: 'twin', delay: 680 },
      { xr: 0.5, yr: 0.18, kind: 'crackle', delay: 920 },
    ];
    for (const s of sequence) {
      window.setTimeout(() => {
        if (!this.paused) {
          this.launchRandom(this.width * s.xr, this.height * s.yr, s.kind);
        }
      }, s.delay);
    }
  }

  launchFinaleVolley(friendName) {
    this.launchTextFirework('2027', { yRatio: 0.2, accentColor: '#ffe7a8' });
    window.setTimeout(() => {
      if (!this.paused) this.launchGrandSalvo(friendName);
    }, 520);
  }

  spawnLantern(wishText, author = '') {
    const clean = String(wishText ?? '').trim().slice(0, 26);
    if (!clean) return;
    if (this.lanterns.length >= 12) this.lanterns.shift();
    this.lanterns.push({
      x: this.width * (0.24 + Math.random() * 0.52),
      y: this.height * 0.56,
      vy: this.reducedMotion ? 10 : 22 + Math.random() * 10,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 12 + Math.random() * 14,
      scale: 1.05 + Math.random() * 0.22,
      text: clean,
      author: String(author ?? '').trim().slice(0, 10),
      age: 0,
      life: 24,
    });
    this.sound?.playChime('lantern');
  }

  #horizonY() {
    return Math.round(this.height * 0.86);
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

    this.#drawBackground(now, dt);
    this.#updateAndDrawLanterns(dt, now);
    this.#updateAndDrawRockets(dt);
    this.#updateAndDrawParticles(dt, now);
    this.#drawHorizonAndLake(now);
  }

  #initBackdrop() {
    const horizon = this.#horizonY();
    const starCount = Math.min(95, Math.floor((this.width * horizon) / 4800));
    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * horizon * 0.82,
      r: 0.55 + Math.random() * 1.45,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.9,
    }));

    const snowCount = this.reducedMotion ? 16 : 38;
    this.snowflakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * horizon,
      r: 0.9 + Math.random() * 1.7,
      vy: 12 + Math.random() * 20,
      drift: Math.random() * Math.PI * 2,
    }));

    this.horizonBuildings = [];
    let x = -6;
    while (x < this.width + 20) {
      const w = 18 + Math.random() * 32;
      const h = 18 + Math.random() * 48;
      const roof = Math.random() < 0.35 ? 10 : 0;
      const windows = [];
      for (let wy = 7; wy < h - 8; wy += 10) {
        for (let wx = 4; wx < w - 7; wx += 8) {
          if (Math.random() < 0.38) {
            windows.push({ wx, wy, warm: Math.random() < 0.75 });
          }
        }
      }
      this.horizonBuildings.push({ x, w, h, roof, windows });
      x += w + 2;
    }
  }

  #drawStaticBackdrop() {
    this.#drawBackground(performance.now(), 0);
    this.#drawHorizonAndLake(performance.now());
  }

  #drawBackground(now, dt) {
    const horizon = this.#horizonY();
    const [c0, c1, c2] = SKY_GRADIENTS[this.theme];
    const grad = this.ctx.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, c0);
    grad.addColorStop(0.65, c1);
    grad.addColorStop(1, c2);
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Dynamic sky illumination from recent firework bursts (never full-screen strobe)
    for (let i = this.skyFlashes.length - 1; i >= 0; i -= 1) {
      const fl = this.skyFlashes[i];
      fl.age += dt;
      if (fl.age >= fl.life) {
        this.skyFlashes.splice(i, 1);
        continue;
      }
      const alpha = (1 - fl.age / fl.life) * fl.strength;
      const rad = this.ctx.createRadialGradient(fl.x, fl.y, 6, fl.x, fl.y, fl.radius);
      rad.addColorStop(0, this.#hexWithAlpha(fl.color, alpha));
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this.ctx.fillStyle = rad;
      this.ctx.fillRect(0, 0, this.width, horizon);
    }

    const t = now / 1000;
    for (const s of this.stars) {
      const alpha = this.reducedMotion
        ? 0.55
        : 0.28 + 0.56 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      this.ctx.fillStyle = `rgba(255, 248, 226, ${alpha.toFixed(3)})`;
      this.ctx.beginPath();
      this.ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (const f of this.snowflakes) {
      if (!this.reducedMotion) {
        f.y += f.vy * dt;
        f.x += Math.sin(t + f.drift) * 0.22;
        if (f.y > horizon) {
          f.y = -4;
          f.x = Math.random() * this.width;
        }
      }
      this.ctx.beginPath();
      this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  #drawHorizonAndLake(now) {
    const horizon = this.#horizonY();
    const lakeHeight = this.height - horizon;
    const t = now / 1000;

    // Dark winter skyline silhouettes
    this.ctx.globalCompositeOperation = 'source-over';
    for (const b of this.horizonBuildings) {
      this.ctx.fillStyle = '#070b18';
      this.ctx.fillRect(b.x, horizon - b.h, b.w, b.h + 2);
      if (b.roof > 0) {
        this.ctx.beginPath();
        this.ctx.moveTo(b.x - 1, horizon - b.h);
        this.ctx.lineTo(b.x + b.w / 2, horizon - b.h - b.roof);
        this.ctx.lineTo(b.x + b.w + 1, horizon - b.h);
        this.ctx.closePath();
        this.ctx.fill();
      }
      for (const win of b.windows) {
        this.ctx.fillStyle = win.warm
          ? 'rgba(255, 214, 132, 0.48)'
          : 'rgba(182, 224, 255, 0.36)';
        this.ctx.fillRect(b.x + win.wx, horizon - b.h + win.wy, 2.8, 4.5);
      }
    }

    // Frozen lakeside water backdrop
    const lakeGrad = this.ctx.createLinearGradient(0, horizon, 0, this.height);
    lakeGrad.addColorStop(0, 'rgba(6, 11, 26, 0.92)');
    lakeGrad.addColorStop(1, 'rgba(3, 6, 14, 0.98)');
    this.ctx.fillStyle = lakeGrad;
    this.ctx.fillRect(0, horizon, this.width, lakeHeight);

    // Horizon shoreline shimmer
    this.ctx.fillStyle = 'rgba(255, 232, 184, 0.22)';
    this.ctx.fillRect(0, horizon, this.width, 1);

    // Mirror active sky flashes & glowing particles onto lake ripples
    this.ctx.globalCompositeOperation = 'lighter';
    for (const fl of this.skyFlashes) {
      const ratio = 1 - fl.age / fl.life;
      const rx = fl.x;
      const ry = horizon + Math.min(lakeHeight * 0.72, (horizon - fl.y) * 0.24);
      const rad = this.ctx.createRadialGradient(rx, ry, 2, rx, ry, fl.radius * 0.55);
      rad.addColorStop(0, this.#hexWithAlpha(fl.color, ratio * 0.22));
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this.ctx.fillStyle = rad;
      this.ctx.fillRect(0, horizon, this.width, lakeHeight);
    }

    const stride = Math.max(1, Math.floor(this.particles.length / 90));
    for (let i = 0; i < this.particles.length; i += stride) {
      const p = this.particles[i];
      if (p.y >= horizon) continue;
      const dist = horizon - p.y;
      const ry = horizon + dist * 0.2;
      if (ry > this.height) continue;
      const ripple = Math.sin(t * 4.5 + ry * 0.35 + p.x * 0.05) * 4;
      const alpha = Math.max(0, (1 - p.age / p.life) * 0.26);
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x + ripple - 4, ry, 8, 1.5);
    }
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = 'source-over';
  }

  #updateAndDrawLanterns(dt, now) {
    const t = now / 1000;
    this.ctx.globalCompositeOperation = 'source-over';
    for (let i = this.lanterns.length - 1; i >= 0; i -= 1) {
      const l = this.lanterns[i];
      l.age += dt;
      l.y -= l.vy * dt;
      if (l.age >= l.life || l.y < -80) {
        this.lanterns.splice(i, 1);
        continue;
      }

      const x = l.x + Math.sin(t * 0.9 + l.swayPhase) * l.swayAmp;
      const fade = l.age < 1.2 ? l.age / 1.2 : Math.min(1, (l.life - l.age) / 3);
      const w = 30 * l.scale;
      const h = 38 * l.scale;

      this.ctx.save();
      this.ctx.globalAlpha = fade;

      // Soft warm lantern aura
      const glow = this.ctx.createRadialGradient(x, l.y, 4, x, l.y, w * 1.9);
      glow.addColorStop(0, 'rgba(255, 198, 108, 0.45)');
      glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
      this.ctx.fillStyle = glow;
      this.ctx.beginPath();
      this.ctx.arc(x, l.y, w * 1.9, 0, Math.PI * 2);
      this.ctx.fill();

      // Lantern body
      const bodyGrad = this.ctx.createLinearGradient(x, l.y - h / 2, x, l.y + h / 2);
      bodyGrad.addColorStop(0, '#ff8e53');
      bodyGrad.addColorStop(0.55, '#ffd07a');
      bodyGrad.addColorStop(1, '#fff2c4');
      this.ctx.fillStyle = bodyGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(x - w * 0.42, l.y - h * 0.45);
      this.ctx.quadraticCurveTo(x, l.y - h * 0.62, x + w * 0.42, l.y - h * 0.45);
      this.ctx.lineTo(x + w * 0.28, l.y + h * 0.45);
      this.ctx.lineTo(x - w * 0.28, l.y + h * 0.45);
      this.ctx.closePath();
      this.ctx.fill();

      // Wish text caption below lantern
      this.ctx.font = '600 11px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = 'rgba(255, 240, 200, 0.92)';
      this.ctx.fillText(l.text, x, l.y + h * 0.78);

      this.ctx.restore();
    }
  }

  #updateAndDrawRockets(dt) {
    this.ctx.globalCompositeOperation = 'lighter';
    for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
      const r = this.rockets[i];
      r.progress += dt / r.duration;
      const ease = 1 - Math.pow(1 - Math.min(r.progress, 1), 2.15);
      const nx = r.x + (r.tx - r.x) * ease;
      const ny = r.y + (r.ty - r.y) * ease;
      r.trail.push({ x: nx, y: ny });
      if (r.trail.length > 9) r.trail.shift();

      this.ctx.strokeStyle = r.color;
      this.ctx.lineWidth = 2.2;
      this.ctx.beginPath();
      for (let j = 0; j < r.trail.length; j += 1) {
        const pt = r.trail[j];
        if (j === 0) this.ctx.moveTo(pt.x, pt.y);
        else this.ctx.lineTo(pt.x, pt.y);
      }
      this.ctx.stroke();

      // Subtle rising trail spark
      if (Math.random() < 0.55) {
        this.#pushParticle({
          x: nx,
          y: ny,
          vx: (Math.random() - 0.5) * 26,
          vy: 20 + Math.random() * 25,
          drag: 0.94,
          gravity: 50,
          age: 0,
          life: 0.28 + Math.random() * 0.16,
          size: 1.3,
          color: '#ffe9b8',
          strobe: false,
        });
      }

      if (r.progress >= 1) {
        if (r.kind === 'text') {
          this.#spawnTextParticles(r.textPoints, r.tx, r.ty, r.color, false);
          this.#addSkyFlash(r.tx, r.ty, r.color, 180, 0.2);
          this.sound?.playBurst(1.3);
        } else {
          this.#explodeShell(r.tx, r.ty, r.color, r.kind, 1);
        }
        this.rockets.splice(i, 1);
      }
    }
  }

  #updateAndDrawParticles(dt, now) {
    this.ctx.globalCompositeOperation = 'lighter';
    const t = now / 1000;
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        if (p.crackle) {
          this.#spawnMiniCrackle(p.x, p.y, p.color);
        }
        this.particles.splice(i, 1);
        continue;
      }

      const prevX = p.x;
      const prevY = p.y;

      if (p.targetX !== undefined) {
        p.x += (p.targetX - p.x) * Math.min(1, dt * 8.2);
        p.y += (p.targetY - p.y) * Math.min(1, dt * 8.2);
        if (p.age > p.life * 0.68) {
          p.targetY += dt * 22;
        }
      } else {
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      const ratio = 1 - p.age / p.life;
      let alpha = Math.max(0, Math.min(1, ratio * 1.2));
      if (p.strobe) {
        alpha *= 0.45 + 0.55 * Math.abs(Math.sin(t * 22 + p.phase));
      }

      this.ctx.globalAlpha = alpha;
      if (p.trailLine) {
        this.ctx.strokeStyle = p.color;
        this.ctx.lineWidth = Math.max(1, p.size * 0.85);
        this.ctx.beginPath();
        this.ctx.moveTo(prevX, prevY);
        this.ctx.lineTo(p.x, p.y);
        this.ctx.stroke();
      }

      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * ratio), 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  #addSkyFlash(x, y, color, radius = 160, strength = 0.16) {
    if (this.reducedMotion) return;
    this.skyFlashes.push({ x, y, color, radius, strength, age: 0, life: 0.48 });
  }

  #pushParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  #explodeShell(x, y, color, kind, scale) {
    const palette = PALETTES[this.theme];
    const secondary = palette[Math.floor(Math.random() * palette.length)];
    this.#addSkyFlash(x, y, color, 175 * scale, 0.17);

    if (kind === 'willow') {
      const count = Math.round(52 * scale);
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
        const speed = (60 + Math.random() * 115) * scale;
        this.#pushParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          drag: 0.945,
          gravity: 92,
          age: 0,
          life: 1.7 + Math.random() * 0.7,
          size: 1.75,
          color: i % 4 === 0 ? '#fff6d8' : '#ffd27d',
          trailLine: true,
          strobe: true,
          phase: i,
        });
      }
      this.sound?.playBurst(1.05);
      return;
    }

    if (kind === 'ring') {
      const count = Math.round(44 * scale);
      const speed = 138 * scale;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count;
        this.#pushParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.85,
          drag: 0.96,
          gravity: 48,
          age: 0,
          life: 1.15 + Math.random() * 0.35,
          size: 2.1,
          color: i % 2 === 0 ? color : secondary,
          trailLine: true,
        });
      }
      this.sound?.playBurst(0.95);
      return;
    }

    if (kind === 'twin') {
      this.#explodeShell(x, y, color, 'ring', scale * 0.85);
      const inner = Math.round(28 * scale);
      for (let i = 0; i < inner; i += 1) {
        const angle = (Math.PI * 2 * i) / inner;
        const speed = 70 * scale;
        this.#pushParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.955,
          gravity: 54,
          age: 0,
          life: 1.05 + Math.random() * 0.3,
          size: 1.9,
          color: secondary,
          strobe: true,
          phase: i * 0.6,
        });
      }
      return;
    }

    if (kind === 'crackle') {
      const count = Math.round(32 * scale);
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = (85 + Math.random() * 115) * scale;
        this.#pushParticle({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.955,
          gravity: 64,
          age: 0,
          life: 0.55 + Math.random() * 0.35,
          size: 2.0,
          color,
          trailLine: true,
          crackle: i % 2 === 0,
        });
      }
      this.sound?.playBurst(1.0);
      window.setTimeout(() => this.sound?.playCrackle(), 480);
      return;
    }

    if (kind === 'snowflake') {
      const branches = 6;
      for (let b = 0; b < branches; b += 1) {
        const baseAngle = (Math.PI * 2 * b) / branches;
        for (let r = 1; r <= 7; r += 1) {
          const speed = r * 20 * scale;
          this.#pushParticle({
            x,
            y,
            vx: Math.cos(baseAngle) * speed,
            vy: Math.sin(baseAngle) * speed,
            drag: 0.96,
            gravity: 34,
            age: 0,
            life: 1.35 + Math.random() * 0.35,
            size: 1.9,
            color: r % 2 === 0 ? '#eef9ff' : color,
            strobe: true,
            phase: r + b,
          });
          if (r >= 4 && r <= 6) {
            for (const side of [-0.45, 0.45]) {
              this.#pushParticle({
                x,
                y,
                vx: Math.cos(baseAngle + side) * speed * 0.78,
                vy: Math.sin(baseAngle + side) * speed * 0.78,
                drag: 0.96,
                gravity: 36,
                age: 0,
                life: 1.25,
                size: 1.6,
                color: '#ffffff',
              });
            }
          }
        }
      }
      this.sound?.playBurst(1.0);
      return;
    }

    if (kind === 'heart') {
      const count = Math.round(54 * scale);
      for (let i = 0; i < count; i += 1) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        this.#pushParticle({
          x,
          y,
          vx: hx * 7.4 * scale,
          vy: hy * 7.4 * scale,
          drag: 0.958,
          gravity: 46,
          age: 0,
          life: 1.45 + Math.random() * 0.4,
          size: 2.1,
          color: i % 4 === 0 ? '#fff2f7' : color,
          strobe: true,
          phase: i,
        });
      }
      this.sound?.playBurst(1.1);
      return;
    }

    // Default peony
    const count = Math.round(56 * scale);
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = (68 + Math.random() * 140) * scale;
      this.#pushParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.96,
        gravity: 62,
        age: 0,
        life: 1.0 + Math.random() * 0.72,
        size: 1.65 + Math.random() * 1.5,
        color: i % 3 === 0 ? secondary : color,
        trailLine: i % 2 === 0,
      });
    }
    this.sound?.playBurst(0.95);
  }

  #spawnMiniCrackle(x, y, color) {
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const speed = 32 + Math.random() * 48;
      this.#pushParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.93,
        gravity: 75,
        age: 0,
        life: 0.34 + Math.random() * 0.22,
        size: 1.4,
        color: i % 2 === 0 ? '#ffffff' : color,
      });
    }
  }

  #sampleHexTextPoints(text) {
    const off = document.createElement('canvas');
    const maxWidth = Math.min(this.width - 32, 360);
    const fontSize = text.length <= 4 ? 72 : text.length <= 8 ? 50 : 36;
    off.width = Math.max(240, Math.floor(maxWidth));
    off.height = 122;

    const octx = off.getContext('2d');
    if (!octx) return [];
    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `700 ${fontSize}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
    octx.fillText(text, off.width / 2, off.height / 2, off.width - 14);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    const stepX = 3;
    const stepY = 3;
    const pts = [];
    for (let row = 0, y = 0; y < off.height; row += 1, y += stepY) {
      const offset = row % 2 === 0 ? 0 : Math.floor(stepX / 2);
      for (let x = offset; x < off.width; x += stepX) {
        if (img[(y * off.width + x) * 4 + 3] > 140) {
          pts.push({ dx: x - off.width / 2, dy: y - off.height / 2 });
        }
      }
    }

    if (pts.length > 420) {
      const stride = pts.length / 420;
      const sampled = [];
      for (let i = 0; i < 420; i += 1) {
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
        x: instant ? cx + pt.dx : cx + (Math.random() - 0.5) * 18,
        y: instant ? cy + pt.dy : cy + (Math.random() - 0.5) * 18,
        targetX: cx + pt.dx,
        targetY: cy + pt.dy,
        vx: 0,
        vy: 0,
        drag: 0.98,
        gravity: 0,
        age: 0,
        life: 2.85 + Math.random() * 0.55,
        size: 1.85,
        color: i % 5 === 0 ? altColor : primaryColor,
        strobe: i % 4 === 0,
        phase: i * 0.7,
      });
    }
  }

  #hexWithAlpha(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }
}
