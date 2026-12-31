export const TARGET_YEAR = 2027;
export const TARGET_NEW_YEAR_MS = Date.parse('2027-01-01T00:00:00+08:00');

export const ALLOWED_THEMES = Object.freeze(['gold', 'crimson', 'aurora', 'sakura']);

export const DEFAULT_WISH = Object.freeze({
  to: '亲爱的朋友',
  from: '你的好朋友',
  msg: '谢谢你在 2026 的陪伴与照亮。\n2027，愿我们平安顺遂、所念皆星河，永远有随时见面的底气！',
  theme: 'gold',
});

export const MESSAGE_PRESETS = Object.freeze([
  {
    id: 'bestie',
    label: '铁子死党',
    theme: 'gold',
    msg: '2026 一起熬过的夜、吹过的风都算数！\n2027 祝你暴富暴开心，有事随时叫我，烟花和酒我都奉陪！',
  },
  {
    id: 'soulmate',
    label: '走心挚友',
    theme: 'aurora',
    msg: '谢谢你在过去一年接住我的碎碎念。\n2027 愿你被世界温柔偏爱，不必赶路，也能随时遇见好风景。',
  },
  {
    id: 'crush',
    label: '心动告白',
    theme: 'sakura',
    msg: '跨年的烟花有很多束，但这一场只写你的名字。\n2027 的四季，很想和你一起慢慢走过。',
  },
  {
    id: 'family',
    label: '亲友贺岁',
    theme: 'crimson',
    msg: '岁岁常欢愉，年年皆胜意。\n愿你在 2027 平安喜乐、身体健康，所有期盼都如期而至！',
  },
]);

export const FORTUNES_2027 = Object.freeze([
  {
    no: '第 01 签',
    rank: '上上签 · 大吉',
    title: '所念皆星河',
    verse: '去年埋下的伏笔，今年都会悄悄开花。放心去追你最想做的那件事。',
    tag: '开运词：心想事成',
  },
  {
    no: '第 02 签',
    rank: '上上签 · 暴富',
    title: '财运一路飙',
    verse: '正财稳稳涨，偏财偶遇喜。2027 钱包鼓鼓，想买的东西不用犹豫。',
    tag: '开运词：财源滚滚',
  },
  {
    no: '第 03 签',
    rank: '上上签 · 相逢',
    title: '随时能见面',
    verse: '好朋友永远在线，想见的人总在顺路的转角。今年会有很多开心合照。',
    tag: '开运词：双向奔赴',
  },
  {
    no: '第 04 签',
    rank: '上吉签 · 进阶',
    title: '万事皆顺意',
    verse: '卡壳已久的难题会迎来神转折，轻舟已过万重山，前路全是坦途。',
    tag: '开运词：逢考必过',
  },
  {
    no: '第 05 签',
    rank: '上上签 · 发光',
    title: '自带高光场',
    verse: '不必讨好任何人，做你自己就已经足够耀眼。今年会有意想不到的赏识。',
    tag: '开运词：闪闪发光',
  },
  {
    no: '第 06 签',
    rank: '上吉签 · 平安',
    title: '岁岁无烦忧',
    verse: '吃得香、睡得沉、情绪稳，家人朋友都健康平安，这就是最顶级的福气。',
    tag: '开运词：平安顺遂',
  },
  {
    no: '第 07 签',
    rank: '上上签 · 心动',
    title: '温柔撞满怀',
    verse: '浪漫不止在烟花落下的这一秒，2027 会有让你嘴角上扬的好消息降临。',
    tag: '开运词：好事花生',
  },
  {
    no: '第 08 签',
    rank: '上吉签 · 远行',
    title: '山海任我游',
    verse: '攒够假期与好心情，今年一定会去到一直想去的城市，看一场绝美日落。',
    tag: '开运词：自由如风',
  },
  {
    no: '第 09 签',
    rank: '上上签 · 锦鲤',
    title: '好运挡不住',
    verse: '抢票必中、抽奖必灵、出门恰逢绿灯。2027 你就是朋友圈的隐藏锦鲤。',
    tag: '开运词：锦鲤附体',
  },
  {
    no: '第 10 签',
    rank: '上吉签 · 治愈',
    title: '坏事全清零',
    verse: '把 2026 的疲惫留在零点之前，新年第一束烟花已经帮你一键刷新状态。',
    tag: '开运词：满血重启',
  },
  {
    no: '第 11 签',
    rank: '上上签 · 突破',
    title: '灵感大爆发',
    verse: '不管是工作、学习还是热爱，2027 都会交出一份让自己骄傲的代表作。',
    tag: '开运词：火力全开',
  },
  {
    no: '第 12 签',
    rank: '上上签 · 圆满',
    title: '烟火伴长明',
    verse: '大事圆满，小事舒心，身边永远有热气腾腾的饭局和说不完的笑话。',
    tag: '开运词：圆满欢喜',
  },
]);

const LIMITS = Object.freeze({
  to: 24,
  from: 20,
  msg: 180,
  lantern: 26,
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

export function drawFortune(randomFn = Math.random, excludeNo = '') {
  const pool = excludeNo
    ? FORTUNES_2027.filter((item) => item.no !== excludeNo)
    : FORTUNES_2027;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * pool.length);
  return pool[idx] || FORTUNES_2027[0];
}

export function computeCountdownState(nowMs, targetMs = TARGET_NEW_YEAR_MS) {
  const pad = (n) => String(n).padStart(2, '0');
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) {
    const elapsedSeconds = Math.floor(Math.abs(diffMs) / 1000);
    const eDays = Math.floor(elapsedSeconds / 86400);
    const eHours = Math.floor((elapsedSeconds % 86400) / 3600);
    const eMinutes = Math.floor((elapsedSeconds % 3600) / 60);
    const eSecs = elapsedSeconds % 60;

    const elapsedFormatted =
      elapsedSeconds < 60
        ? '2027 新年快乐'
        : eDays > 0
          ? `第 ${eDays + 1} 天 ${pad(eHours)}:${pad(eMinutes)}`
          : `${pad(eHours)}:${pad(eMinutes)}:${pad(eSecs)}`;

    return {
      phase: 'celebrating',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      elapsedSeconds,
      label: elapsedSeconds < 60 ? '已抵达' : '2027 已开启',
      formatted: elapsedFormatted,
    };
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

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
    elapsedSeconds: 0,
    label: totalSeconds <= 10 ? '零点倒数' : '距离 2027',
    formatted,
  };
}
