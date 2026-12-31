import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_THEMES,
  DEFAULT_WISH,
  FORTUNES_2027,
  MESSAGE_PRESETS,
  TARGET_NEW_YEAR_MS,
  buildShareUrl,
  computeCountdownState,
  drawFortune,
  parseWishFromLocation,
} from '../src/config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('URL parsing falls back to defaults and supports all 4 themes including sakura', () => {
  const res = parseWishFromLocation('', '');
  assert.equal(res.to, DEFAULT_WISH.to);
  assert.equal(res.from, DEFAULT_WISH.from);
  assert.equal(res.msg, DEFAULT_WISH.msg);
  assert.equal(res.theme, 'gold');
  assert.equal(res.demoSeconds, null);

  for (const t of ALLOWED_THEMES) {
    assert.equal(parseWishFromLocation(`?theme=${t}`, '').theme, t);
  }
  assert.equal(parseWishFromLocation('?theme=invalid', '').theme, 'gold');
});

test('URL parsing handles Chinese, emoji, hash shorthand, and truncation boundaries', () => {
  const longName = '✨好友'.repeat(20);
  const res = parseWishFromLocation(
    `?to=${encodeURIComponent(longName)}&from=${encodeURIComponent('阿泽🎉')}&msg=${encodeURIComponent('2027一起暴富🚀')}&theme=sakura&demo=10`,
    '',
  );
  assert.equal(Array.from(res.to).length <= 24, true);
  assert.equal(res.from, '阿泽🎉');
  assert.equal(res.msg, '2027一起暴富🚀');
  assert.equal(res.theme, 'sakura');
  assert.equal(res.demoSeconds, 10);

  const hashOnly = parseWishFromLocation('', '#' + encodeURIComponent('小鹿'));
  assert.equal(hashOnly.to, '小鹿');
});

test('URL round-trip serialization keeps share link clean and preserves XSS string safely as plain text', () => {
  const payload = '<img src=x onerror=alert(1)>';
  const shareUrl = buildShareUrl('https://3120alexbb-cpu.github.io/ny2027-fireworks/', {
    to: payload,
    from: '土豆粉',
    msg: '新年好',
    theme: 'crimson',
  });
  const parsedUrl = new URL(shareUrl);
  const roundTrip = parseWishFromLocation(parsedUrl.search, parsedUrl.hash);
  assert.equal(roundTrip.to, payload.slice(0, 24));
  assert.equal(roundTrip.from, '土豆粉');
  assert.equal(roundTrip.theme, 'crimson');

  const defaultUrl = buildShareUrl('https://3120alexbb-cpu.github.io/ny2027-fireworks/', DEFAULT_WISH);
  assert.equal(defaultUrl, 'https://3120alexbb-cpu.github.io/ny2027-fireworks/');
});

test('Countdown state transitions cleanly before, at, and after 2027 midnight', () => {
  const t11 = computeCountdownState(TARGET_NEW_YEAR_MS - 10_500, TARGET_NEW_YEAR_MS);
  assert.equal(t11.phase, 'counting');
  assert.equal(t11.totalSeconds, 11);

  const t10 = computeCountdownState(TARGET_NEW_YEAR_MS - 9_500, TARGET_NEW_YEAR_MS);
  assert.equal(t10.phase, 'final10');
  assert.equal(t10.totalSeconds, 10);

  const t0 = computeCountdownState(TARGET_NEW_YEAR_MS, TARGET_NEW_YEAR_MS);
  assert.equal(t0.phase, 'celebrating');
  assert.equal(t0.label, '已抵达');

  const tAfter15m = computeCountdownState(TARGET_NEW_YEAR_MS + 905_000, TARGET_NEW_YEAR_MS);
  assert.equal(tAfter15m.phase, 'celebrating');
  assert.equal(tAfter15m.label, '2027 已开启');
  assert.equal(tAfter15m.formatted, '00:15:05');
});

test('2027 fortunes and relationship presets are complete and non-repeating on redraw', () => {
  assert.equal(FORTUNES_2027.length, 12);
  assert.equal(MESSAGE_PRESETS.length, 4);

  const first = drawFortune(() => 0);
  assert.equal(first.no, '第 01 签');
  const second = drawFortune(() => 0, first.no);
  assert.notEqual(second.no, first.no);
});

test('Poteto-method static hard constraints hold across all v2 HTML/CSS/JS files', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
  const jsFiles = ['config.js', 'audio.js', 'fireworks.js', 'poster.js', 'app.js'].map((f) =>
    fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'),
  );

  for (const code of jsFiles) {
    assert.equal(/\b(innerHTML|outerHTML|document\.write)\b/.test(code), false);
  }
  assert.equal(/https?:\/\//.test(html), false, 'No external CDN blocking in index.html');
  assert.equal((html.match(/<dialog[^>]+closedby="any"/g) || []).length, 3);
  assert.match(css, /100dvh/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /overscroll-behavior:\s*contain/);
});
