import {
  MESSAGE_PRESETS,
  TARGET_NEW_YEAR_MS,
  buildShareUrl,
  computeCountdownState,
  drawFortune,
  parseWishFromLocation,
  sanitizeField,
} from './config.js';
import { SoundEngine } from './audio.js';
import { FireworksEngine } from './fireworks.js';
import { renderMemorialPoster } from './poster.js';

const els = {
  body: document.body,
  canvas: document.getElementById('skyCanvas'),
  countdownPill: document.getElementById('countdownPill'),
  countdownLabel: document.getElementById('countdownLabel'),
  countdownTime: document.getElementById('countdownTime'),
  demoBtn: document.getElementById('demoBtn'),
  soundBtn: document.getElementById('soundBtn'),
  soundIcon: document.getElementById('soundIcon'),
  motionBtn: document.getElementById('motionBtn'),
  motionIcon: document.getElementById('motionIcon'),
  envelopeView: document.getElementById('envelopeView'),
  envelopeTo: document.getElementById('envelopeTo'),
  envelopeFrom: document.getElementById('envelopeFrom'),
  openBtn: document.getElementById('openBtn'),
  celebrationView: document.getElementById('celebrationView'),
  heroSub: document.getElementById('heroSub'),
  heroTitle: document.getElementById('heroTitle'),
  letterCard: document.getElementById('letterCard'),
  letterTo: document.getElementById('letterTo'),
  letterFrom: document.getElementById('letterFrom'),
  letterBody: document.getElementById('letterBody'),
  letterFortuneChip: document.getElementById('letterFortuneChip'),
  hideLetterBtn: document.getElementById('hideLetterBtn'),
  expandLetterBtn: document.getElementById('expandLetterBtn'),
  actionDock: document.getElementById('actionDock'),
  salvoBtn: document.getElementById('salvoBtn'),
  fortuneBtn: document.getElementById('fortuneBtn'),
  fortuneDialog: document.getElementById('fortuneDialog'),
  fortuneMeta: document.getElementById('fortuneMeta'),
  fortuneTitle: document.getElementById('fortuneTitle'),
  fortuneVerse: document.getElementById('fortuneVerse'),
  fortuneTag: document.getElementById('fortuneTag'),
  drawFortuneBtn: document.getElementById('drawFortuneBtn'),
  lanternForm: document.getElementById('lanternForm'),
  lanternInput: document.getElementById('lanternInput'),
  posterBtn: document.getElementById('posterBtn'),
  posterDialog: document.getElementById('posterDialog'),
  posterImage: document.getElementById('posterImage'),
  downloadPosterLink: document.getElementById('downloadPosterLink'),
  customizeBtn: document.getElementById('customizeBtn'),
  customizerDialog: document.getElementById('customizerDialog'),
  presetBar: document.getElementById('presetBar'),
  customizerForm: document.getElementById('customizerForm'),
  inputTo: document.getElementById('inputTo'),
  inputFrom: document.getElementById('inputFrom'),
  inputMsg: document.getElementById('inputMsg'),
  shareUrlInput: document.getElementById('shareUrlInput'),
  toastStatus: document.getElementById('toastStatus'),
};

const sound = new SoundEngine();
const fireworks = new FireworksEngine(els.canvas, sound);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let wish = parseWishFromLocation(window.location.search, window.location.hash);
let targetMs =
  wish.demoSeconds !== null
    ? Date.now() + wish.demoSeconds * 1000
    : TARGET_NEW_YEAR_MS;
let isOpened = false;
let lastCountdownSecond = null;
let midnightTriggered = false;
let toastTimer = 0;
let typewriterTimer = 0;
let currentFortune = null;
let lastLanternWish = '';
let draggingSky = false;
let lastDragLaunchMs = 0;

function showToast(text) {
  clearTimeout(toastTimer);
  els.toastStatus.textContent = text;
  els.toastStatus.classList.add('is-visible');
  toastTimer = window.setTimeout(() => {
    els.toastStatus.classList.remove('is-visible');
  }, 2200);
}

function renderLetterText(fullText, animate = false) {
  clearInterval(typewriterTimer);
  if (!animate || reducedMotion) {
    els.letterBody.textContent = fullText;
    return;
  }
  const chars = Array.from(fullText);
  let idx = 0;
  els.letterBody.textContent = '';
  typewriterTimer = window.setInterval(() => {
    idx += 2;
    els.letterBody.textContent = chars.slice(0, idx).join('');
    if (idx >= chars.length) {
      clearInterval(typewriterTimer);
    }
  }, 38);
}

function applyWish(nextWish, { animateLetter = false } = {}) {
  wish = nextWish;
  els.body.dataset.theme = wish.theme;
  fireworks.setTheme(wish.theme);

  document.title = `2027 跨年烟花信 · 致 ${wish.to}`;
  els.envelopeTo.textContent = wish.to;
  els.envelopeFrom.textContent = wish.from;
  els.letterTo.textContent = wish.to;
  els.letterFrom.textContent = wish.from;
  els.heroSub.textContent = `致 ${wish.to} 的 2027 夜空`;
  renderLetterText(wish.msg, animateLetter);

  syncCustomizerInputs();
}

function syncCustomizerInputs() {
  els.inputTo.value = wish.to;
  els.inputFrom.value = wish.from;
  els.inputMsg.value = wish.msg;
  const radio = els.customizerForm.querySelector(
    `input[name="theme"][value="${wish.theme}"]`,
  );
  if (radio) radio.checked = true;
  updateShareUrlPreview();
}

function readCustomizerDraft() {
  const checked = els.customizerForm.querySelector('input[name="theme"]:checked');
  return {
    to: els.inputTo.value,
    from: els.inputFrom.value,
    msg: els.inputMsg.value,
    theme: checked ? checked.value : wish.theme,
  };
}

function updateShareUrlPreview() {
  els.shareUrlInput.value = buildShareUrl(window.location.href, readCustomizerDraft());
}

function setLetterCollapsed(collapsed) {
  const next = Boolean(collapsed);
  els.letterCard.classList.toggle('is-collapsed', next);
  els.expandLetterBtn.hidden = !next;
}

function openEnvelope() {
  if (isOpened) return;
  isOpened = true;
  sound.unlock();
  sound.playChime('open');

  els.body.dataset.stage = 'open';
  els.celebrationView.hidden = false;
  els.actionDock.hidden = false;
  renderLetterText(wish.msg, true);

  const hideEnvelope = () => {
    els.envelopeView.hidden = true;
  };
  if (els.envelopeView.getAnimations().length === 0) {
    hideEnvelope();
  } else {
    window.setTimeout(hideEnvelope, 460);
  }

  fireworks.launchGrandSalvo(wish.to);
  window.setTimeout(() => {
    if (!fireworks.paused) fireworks.launchTextFirework('2027', { yRatio: 0.21 });
  }, 1150);
}

function updateCountdown() {
  const state = computeCountdownState(Date.now(), targetMs);
  els.countdownLabel.textContent = state.label;
  els.countdownTime.textContent = state.formatted;
  els.countdownPill.classList.toggle('is-final', state.phase !== 'counting');

  if (state.phase === 'celebrating') {
    els.heroTitle.textContent = '2027 新年快乐！';
    fireworks.setCelebrating(true);
    if (!midnightTriggered) {
      midnightTriggered = true;
      if (isOpened) {
        sound.playChime('midnight');
        fireworks.launchFinaleVolley(wish.to);
      }
    }
    return;
  }

  els.heroTitle.textContent =
    state.phase === 'final10' ? `倒数 ${state.totalSeconds} 秒` : '一起等待 2027 零点';

  if (
    isOpened &&
    state.phase === 'final10' &&
    state.totalSeconds !== lastCountdownSecond
  ) {
    lastCountdownSecond = state.totalSeconds;
    fireworks.launchTextFirework(String(state.totalSeconds), {
      yRatio: 0.25,
      accentColor: '#ffe7a8',
    });
  }
}

function startDemoCountdown() {
  sound.unlock();
  if (!isOpened) openEnvelope();
  targetMs = Date.now() + 10_200;
  midnightTriggered = false;
  lastCountdownSecond = null;
  fireworks.setCelebrating(false);
  updateCountdown();
  showToast('已开启 10 秒跨年倒计时重温');
}

function handleDrawFortune() {
  sound.unlock();
  sound.playChime('fortune');
  currentFortune = drawFortune(Math.random, currentFortune?.no || '');
  els.fortuneMeta.textContent = `${currentFortune.no} · ${currentFortune.rank}`;
  els.fortuneTitle.textContent = currentFortune.title;
  els.fortuneVerse.textContent = currentFortune.verse;
  els.fortuneTag.textContent = currentFortune.tag;
  els.fortuneTag.hidden = false;

  els.letterFortuneChip.textContent = `🎋 2027 好运签：${currentFortune.title}（${currentFortune.rank}）`;
  els.letterFortuneChip.hidden = false;

  fireworks.launchTextFirework(currentFortune.title, { yRatio: 0.26 });
  showToast(`抽中 ${currentFortune.rank} · ${currentFortune.title}`);
}

function refreshPosterModal() {
  const dataUrl = renderMemorialPoster({
    wish,
    fortune: currentFortune,
    lanternWish: lastLanternWish,
  });
  if (!dataUrl) return;
  els.posterImage.src = dataUrl;
  els.downloadPosterLink.href = dataUrl;
  els.downloadPosterLink.download = `2027-烟花贺卡-${wish.to}.png`;
}

function initPresetButtons() {
  for (const preset of MESSAGE_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      els.inputMsg.value = preset.msg;
      const radio = els.customizerForm.querySelector(
        `input[name="theme"][value="${preset.theme}"]`,
      );
      if (radio) radio.checked = true;
      for (const sibling of els.presetBar.querySelectorAll('.preset-btn')) {
        sibling.classList.toggle('is-active', sibling === btn);
      }
      updateShareUrlPreview();
    });
    els.presetBar.append(btn);
  }
}

// Copy button with Invoker Command + Clipboard + safe fallback
const copyTimers = new WeakMap();
let lastCopyAnnouncement = '';

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');

  let message = ok ? '已复制链接' : '复制失败，请手动长按';
  if (message === lastCopyAnnouncement) message += '\u00A0';
  lastCopyAnnouncement = message;

  if (tip) tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    if (tip) tip.textContent = message;
  });

  copyTimers.set(
    button,
    window.setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000),
  );
}

async function copyTarget(button, target) {
  const text = target.matches('input, textarea')
    ? target.value.trim()
    : target.innerText.trim();
  if (!text) return;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (!legacyCopy(text)) {
      throw new Error('Clipboard unavailable');
    }
    reportCopy(button, true);
  } catch {
    const ok = legacyCopy(text);
    reportCopy(button, ok);
  }
}

if ('CommandEvent' in window) {
  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy') {
        copyTarget(event.source, event.target);
      } else if (
        event.command === 'show-modal' &&
        event.target === els.posterDialog
      ) {
        refreshPosterModal();
      }
    },
    true,
  );
} else {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const copyBtn = event.target.closest('button[command="--copy"]');
    if (copyBtn) {
      const target = document.getElementById(copyBtn.getAttribute('commandfor'));
      if (target) copyTarget(copyBtn, target);
      return;
    }
    const modalBtn = event.target.closest('button[command="show-modal"]');
    if (modalBtn) {
      const dialog = document.getElementById(modalBtn.getAttribute('commandfor'));
      if (dialog === els.posterDialog) refreshPosterModal();
      if (dialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    }
  });
}

// Safari fallback for <dialog closedby="any">
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
}

els.openBtn.addEventListener('click', openEnvelope);

// Click or drag across night sky to launch fireworks
els.canvas.addEventListener('pointerdown', (e) => {
  if (!isOpened) return;
  draggingSky = true;
  sound.unlock();
  fireworks.launchRandom(e.clientX, e.clientY);
  lastDragLaunchMs = performance.now();
});

els.canvas.addEventListener('pointermove', (e) => {
  if (!draggingSky || !isOpened) return;
  const now = performance.now();
  if (now - lastDragLaunchMs >= 170) {
    lastDragLaunchMs = now;
    fireworks.launchRandom(e.clientX, e.clientY);
  }
});

window.addEventListener('pointerup', () => {
  draggingSky = false;
});
window.addEventListener('pointercancel', () => {
  draggingSky = false;
});

els.letterBody.addEventListener('click', () => {
  renderLetterText(wish.msg, false);
});

els.salvoBtn.addEventListener('click', () => {
  sound.unlock();
  fireworks.launchGrandSalvo(wish.to);
  showToast(`已为 ${wish.to} 点燃盛大烟花齐射`);
});

els.drawFortuneBtn.addEventListener('click', handleDrawFortune);

els.lanternForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const wishText = sanitizeField(els.lanternInput.value, 'lantern', '');
  if (!wishText) {
    showToast('先写下你的 2027 心愿吧');
    return;
  }
  sound.unlock();
  lastLanternWish = wishText;
  fireworks.spawnLantern(wishText, wish.to);
  els.lanternInput.value = '';
  els.fortuneDialog.close('lantern');
  showToast(`孔明灯「${wishText}」已升空`);
});

els.posterBtn.addEventListener('click', () => {
  refreshPosterModal();
});

els.customizeBtn.addEventListener('click', () => {
  syncCustomizerInputs();
});

els.hideLetterBtn.addEventListener('click', () => setLetterCollapsed(true));
els.expandLetterBtn.addEventListener('click', () => setLetterCollapsed(false));

els.demoBtn.addEventListener('click', startDemoCountdown);

els.soundBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  els.soundIcon.textContent = muted ? '🔇' : '🔊';
  els.soundBtn.setAttribute('aria-label', muted ? '开启音效' : '关闭音效');
  showToast(muted ? '已静音' : '音效已开启');
});

els.motionBtn.addEventListener('click', () => {
  const nextPaused = !fireworks.paused;
  fireworks.setPaused(nextPaused);
  els.motionIcon.textContent = nextPaused ? '▶' : '⏸';
  els.motionBtn.setAttribute(
    'aria-label',
    nextPaused ? '继续烟花动画' : '暂停烟花动画',
  );
});

els.customizerForm.addEventListener('input', updateShareUrlPreview);
els.customizerForm.addEventListener('change', updateShareUrlPreview);

els.customizerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const nextUrl = buildShareUrl(window.location.href, readCustomizerDraft());
  window.history.replaceState(null, '', nextUrl);
  const parsed = parseWishFromLocation(window.location.search, window.location.hash);
  applyWish(parsed, { animateLetter: true });
  els.customizerDialog.close('apply');
  if (!isOpened) openEnvelope();
  else fireworks.launchGrandSalvo(wish.to);
  showToast('已更新祝福，点「定制回赠」可复制链接');
});

window.addEventListener('resize', () => fireworks.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    fireworks.setPaused(true);
  } else if (els.motionIcon.textContent === '⏸') {
    fireworks.setPaused(false);
  }
});

initPresetButtons();
applyWish(wish);
fireworks.start();
updateCountdown();
window.setInterval(updateCountdown, 250);
