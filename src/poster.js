const POSTER_THEMES = {
  gold: {
    sky: ['#050816', '#0e183a', '#1d2d57'],
    accent: '#ffd98a',
    accent2: '#ff9b73',
    cardBg: 'rgba(13, 21, 46, 0.82)',
    border: 'rgba(255, 217, 138, 0.36)',
  },
  crimson: {
    sky: ['#14050c', '#2e0d1d', '#4f182e'],
    accent: '#ffcf87',
    accent2: '#ff6b7a',
    cardBg: 'rgba(38, 12, 24, 0.84)',
    border: 'rgba(255, 207, 135, 0.38)',
  },
  aurora: {
    sky: ['#040d19', '#0b2540', '#16466b'],
    accent: '#8cf5e5',
    accent2: '#67d4ff',
    cardBg: 'rgba(9, 28, 48, 0.82)',
    border: 'rgba(140, 245, 229, 0.38)',
  },
  sakura: {
    sky: ['#16091f', '#2f143f', '#522254'],
    accent: '#ffc2dc',
    accent2: '#ffd79e',
    cardBg: 'rgba(38, 14, 48, 0.84)',
    border: 'rgba(255, 194, 220, 0.4)',
  },
};

function wrapChineseLines(ctx, text, maxWidth, maxLines = 7) {
  const paragraphs = String(text ?? '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    let current = '';
    for (const ch of Array.from(para)) {
      const candidate = current + ch;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) return lines;
      } else {
        current = candidate;
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPosterFirework(ctx, cx, cy, radius, c1, c2) {
  const rays = 36;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.35);
  halo.addColorStop(0, 'rgba(255, 240, 200, 0.22)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.35, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < rays; i += 1) {
    const angle = (Math.PI * 2 * i) / rays;
    const len = radius * (i % 2 === 0 ? 1 : 0.68);
    const ex = cx + Math.cos(angle) * len;
    const ey = cy + Math.sin(angle) * len;
    ctx.strokeStyle = i % 3 === 0 ? c2 : c1;
    ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.6;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 14, cy + Math.sin(angle) * 14);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(ex, ey, i % 2 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderMemorialPoster({ wish, fortune, lanternWish }) {
  const W = 900;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const theme = POSTER_THEMES[wish.theme] || POSTER_THEMES.gold;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.58, theme.sky[1]);
  grad.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Deterministic starfield
  for (let i = 0; i < 110; i += 1) {
    const sx = ((i * 197) % 860) + 20;
    const sy = ((i * 131) % 980) + 20;
    const sr = (i % 3) * 0.9 + 1.1;
    ctx.fillStyle = `rgba(255, 248, 224, ${(0.25 + (i % 5) * 0.14).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized fireworks bursts
  drawPosterFirework(ctx, 210, 290, 128, theme.accent, theme.accent2);
  drawPosterFirework(ctx, 700, 250, 108, theme.accent2, '#ffffff');
  drawPosterFirework(ctx, 450, 440, 155, theme.accent, theme.accent2);

  // Outer golden hairline frame
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 38, 38, W - 76, H - 76, 36);
  ctx.stroke();

  // Top badge
  ctx.fillStyle = theme.accent;
  ctx.font = '700 28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2026  →  2027 · 跨年专属纪念贺卡', W / 2, 118);

  // Big glowing name in the sky
  ctx.save();
  ctx.shadowColor = theme.accent;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#fff9ec';
  ctx.font = '700 84px "Songti SC", "STSong", "Microsoft YaHei", serif';
  ctx.fillText(wish.to, W / 2, 468, W - 150);
  ctx.restore();

  ctx.fillStyle = theme.accent;
  ctx.font = '700 40px "Songti SC", "STSong", "Microsoft YaHei", serif';
  ctx.fillText('2027 新年快乐', W / 2, 542);

  // Letter card
  const cardX = 76;
  const cardY = 630;
  const cardW = W - 152;
  const cardH = fortune ? 490 : 560;

  ctx.fillStyle = theme.cardBg;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.accent;
  ctx.font = '700 28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`TO · ${wish.to}`, cardX + 46, cardY + 72, cardW - 92);

  ctx.fillStyle = '#faf6ee';
  ctx.font = '400 34px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  const lines = wrapChineseLines(ctx, wish.msg, cardW - 92, 6);
  lines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 46, cardY + 146 + idx * 54);
  });

  ctx.strokeStyle = theme.border;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(cardX + 46, cardY + cardH - 94);
  ctx.lineTo(cardX + cardW - 46, cardY + cardH - 94);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(249, 246, 238, 0.72)';
  ctx.font = '500 24px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('2027.01.01 · 烟火长明', cardX + 46, cardY + cardH - 42);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.accent;
  ctx.font = '700 28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`—— ${wish.from}`, cardX + cardW - 46, cardY + cardH - 42, cardW / 2);

  // Optional 2027 Fortune slip box
  if (fortune) {
    const fY = cardY + cardH + 34;
    const fH = 216;
    ctx.fillStyle = theme.cardBg;
    drawRoundedRect(ctx, cardX, fY, cardW, fH, 28);
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accent;
    ctx.font = '700 26px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`🎋 2027 好运签 · ${fortune.no} · ${fortune.rank}`, cardX + 42, fY + 56);

    ctx.fillStyle = '#fff9ec';
    ctx.font = '700 38px "Songti SC", "STSong", "Microsoft YaHei", serif';
    ctx.fillText(fortune.title, cardX + 42, fY + 114);

    ctx.fillStyle = 'rgba(249, 246, 238, 0.86)';
    ctx.font = '400 25px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const fLines = wrapChineseLines(ctx, fortune.verse, cardW - 84, 2);
    fLines.forEach((line, i) => {
      ctx.fillText(line, cardX + 42, fY + 158 + i * 34);
    });
  }

  // Optional lantern wish footer
  ctx.textAlign = 'center';
  if (lanternWish) {
    ctx.fillStyle = theme.accent;
    ctx.font = '600 26px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`🏮 2027 心愿孔明灯：「${lanternWish}」`, W / 2, H - 150, W - 140);
  }

  ctx.fillStyle = 'rgba(249, 246, 238, 0.62)';
  ctx.font = '500 22px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('2027 跨年专属烟花信 · 愿新岁平安喜乐', W / 2, H - 86);

  return canvas.toDataURL('image/png');
}
