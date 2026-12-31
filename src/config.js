export const TARGET_YEAR = 2027;
export const TARGET_NEW_YEAR_MS = Date.parse('2027-01-01T00:00:00+08:00');

export const ALLOWED_THEMES = Object.freeze(['gold', 'crimson', 'aurora']);

export const DEFAULT_WISH = Object.freeze({
  to: '亲爱的朋友',
  from: '你的好朋友',
  msg: '谢谢你在 2026 的陪伴与照亮。\n2027，愿我们平安顺遂、所念皆星河，永远有随时见面的底气！',
  theme: 'gold',
});

const LIMITS = Object.freeze({
  to: 24,
  from: 20,
  msg: 180,
});

function sliceGraphemes(input, maxLen) {
  const cleaned = String(input ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  if (!cleaned) return '';

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'grapheme' });
    const graphemes = Array.from(segmenter.segment(cleaned), (s) => s.segment);
    return graphemes.slice(0, maxLen).join('');
  }
  return Array.from(cleaned).slice(0, maxLen).join('');
}

export function sanitizeField(value, field, fallback) {
  const maxLen = LIMITS[field] ?? 60;
  const sliced = sliceGraphemes(value, maxLen);
  return sliced || fallback;
}

export function normalizeTheme(value) {
  return ALLOWED_THEMES.includes(value) ? value : DEFAULT_WISH.theme;
}

export function parseDemoSeconds(rawDemo) {
  if (rawDemo === null || rawDemo === undefined || rawDemo === '') return null;
  const num = Number(rawDemo);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.min(Math.floor(num), 3600);
}

export function parseWishFromLocation(search = '', hash = '') {
  const params = new URLSearchParams(search);
  const rawHash = String(hash ?? '').replace(/^#/, '').trim();

  let hashTo = '';
  if (rawHash) {
    if (rawHash.includes('=')) {
      const hashParams = new URLSearchParams(rawHash);
      for (const [k, v] of hashParams.entries()) {
        if (!params.has(k)) params.set(k, v);
      }
    } else {
      try {
        hashTo = decodeURIComponent(rawHash);
      } catch {
        hashTo = rawHash;
      }
    }
  }

  const to = sanitizeField(params.get('to') || hashTo, 'to', DEFAULT_WISH.to);
  const from = sanitizeField(params.get('from'), 'from', DEFAULT_WISH.from);
  const msg = sanitizeField(params.get('msg'), 'msg', DEFAULT_WISH.msg);
  const theme = normalizeTheme(params.get('theme'));
  const demoSeconds = parseDemoSeconds(params.get('demo'));

  return { to, from, msg, theme, demoSeconds };
}

export function buildShareUrl(baseHref, wish) {
  const url = new URL(baseHref);
  url.search = '';
  url.hash = '';

  const to = sanitizeField(wish.to, 'to', DEFAULT_WISH.to);
  const from = sanitizeField(wish.from, 'from', DEFAULT_WISH.from);
  const msg = sanitizeField(wish.msg, 'msg', DEFAULT_WISH.msg);
  const theme = normalizeTheme(wish.theme);

  if (to !== DEFAULT_WISH.to) url.searchParams.set('to', to);
  if (from !== DEFAULT_WISH.from) url.searchParams.set('from', from);
  if (msg !== DEFAULT_WISH.msg) url.searchParams.set('msg', msg);
  if (theme !== DEFAULT_WISH.theme) url.searchParams.set('theme', theme);

  return url.toString();
}

export function computeCountdownState(nowMs, targetMs = TARGET_NEW_YEAR_MS) {
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return {
      phase: 'celebrating',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      formatted: '2027 新年快乐',
    };
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n) => String(n).padStart(2, '0');
  const formatted =
    days > 0
      ? `${days}天 ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return {
    phase: totalSeconds <= 10 ? 'final10' : 'counting',
    days,
    hours,
    minutes,
    seconds,
    totalSeconds,
    formatted,
  };
}
