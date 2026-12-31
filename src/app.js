import {
  TARGET_NEW_YEAR_MS,
  buildShareUrl,
  computeCountdownState,
  parseWishFromLocation,
} from './config.js';
import { SoundEngine } from './audio.js';
import { FireworksEngine } from './fireworks.js';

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
  hideLetterBtn: document.getElementById('hideLetterBtn'),
  actionDock: document.getElementById('actionDock'),
  fireNameBtn: document.getElementById('fireNameBtn'),
  toggleLetterBtn: document.getElementById('toggleLetterBtn'),
  toggleLetterLabel: document.getElementById('toggleLetterLabel'),
  customizeBtn: document.getElementById('customizeBtn'),
  customizerDialog: document.getElementById('customizerDialog'),
  customizerForm: document.getElementById('customizerForm'),
  inputTo: document.getElementById('inputTo'),
  inputFrom: document.getElementById('inputFrom'),
  inputMsg: document.getElementById('inputMsg'),
  shareUrlInput: document.getElementById('shareUrlInput'),
  toastStatus: document.getElementById('toastStatus'),
};

const sound = new SoundEngine();
const fireworks = new FireworksEngine(els.canvas, sound);

let wish = parseWishFromLocation(window.location.search, window.location.hash);
let targetMs =
  wish.demoSeconds !== null
    ? Date.now() + wish.demoSeconds * 1000
    : TARGET_NEW_YEAR_MS;
let isOpened = false;
let letterCollapsed = false;
let lastCountdownSecond = null;
let midnightTriggered = false;
let toastTimer = 0;

function showToast(text) {
  clearTimeout(toastTimer);
  els.toastStatus.textContent = text;
  els.toastStatus.classList.add('is-visible');
  toastTimer = window.setTimeout(() => {
    els.toastStatus.classList.remove('is-visible');
  }, 2200);
}

function applyWish(nextWish) {
  wish = nextWish;
  els.body.dataset.theme = wish.theme;
  fireworks.setTheme(wish.theme);

  document.title = `2027 跨年烟花信 · 致 ${wish.to}`;
  els.envelopeTo.textContent = wish.to;
  els.envelopeFrom.textContent = wish.from;
  els.letterTo.textContent = wish.to;
  els.letterFrom.textContent = wish.from;
  els.letterBody.textContent = wish.msg;
  els.heroSub.textContent = `致 ${wish.to} 的 2027 夜空`;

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
  letterCollapsed = Boolean(collapsed);
  els.letterCard.classList.toggle('is-collapsed', letterCollapsed);
  els.toggleLetterLabel.textContent = letterCollapsed ? '展开信纸' : '收起信纸';
}

function openEnvelope() {
  if (isOpened) return;
  isOpened = true;
  sound.unlock();
  sound.playChime('open');

  els.body.dataset.stage = 'open';
  els.celebrationView.hidden = false;
  els.actionDock.hidden = false;

  const hideEnvelope = () => {
    els.envelopeView.hidden = true;
  };
  if (els.envelopeView.getAnimations().length === 0) {
    hideEnvelope();
  } else {
    window.setTimeout(hideEnvelope, 460);
  }

  fireworks.launchTextFirework(wish.to, { yRatio: 0.27 });
  window.setTimeout(() => {
    fireworks.launchTextFirework('2027', { yRatio: 0.2 });
  }, 900);
}

function updateCountdown() {
  const state = computeCountdownState(Date.now(), targetMs);
  els.countdownTime.textContent = state.formatted;
  els.countdownPill.classList.toggle('is-final', state.phase !== 'counting');

  if (state.phase === 'celebrating') {
    els.countdownLabel.textContent = '已抵达';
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

  els.countdownLabel.textContent = state.phase === 'final10' ? '零点倒数' : '距离 2027';
  els.heroTitle.textContent =
    state.phase === 'final10' ? `倒数 ${state.totalSeconds} 秒` : '一起等待 2027 零点';

  if (
    isOpened &&
    state.phase === 'final10' &&
    state.totalSeconds !== lastCountdownSecond
  ) {
    lastCountdownSecond = state.totalSeconds;
    fireworks.launchTextFirework(String(state.totalSeconds), {
      yRatio: 0.24,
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
  showToast('已开启 10 秒跨年倒计时预览');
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
  let pressedOutside = false;
  els.customizerDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e, els.customizerDialog);
  });
  els.customizerDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e, els.customizerDialog)) {
      els.customizerDialog.close();
    }
  });
}

els.openBtn.addEventListener('click', openEnvelope);

els.canvas.addEventListener('pointerdown', (e) => {
  if (!isOpened) return;
  sound.unlock();
  fireworks.launchRandom(e.clientX, e.clientY);
});

els.fireNameBtn.addEventListener('click', () => {
  sound.unlock();
  fireworks.launchTextFirework(wish.to, { yRatio: 0.28 });
  showToast(`已为 ${wish.to} 点燃专属烟花`);
});

els.hideLetterBtn.addEventListener('click', () => setLetterCollapsed(true));
els.toggleLetterBtn.addEventListener('click', () =>
  setLetterCollapsed(!letterCollapsed),
);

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
  applyWish(parsed);
  els.customizerDialog.close('apply');
  if (!isOpened) openEnvelope();
  else fireworks.launchTextFirework(wish.to, { yRatio: 0.27 });
  showToast('已更新祝福，点「定制」可复制链接');
});

els.customizerDialog.addEventListener('close', () => {
  els.customizerDialog.returnValue = '';
});

window.addEventListener('resize', () => fireworks.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    fireworks.setPaused(true);
  } else if (els.motionIcon.textContent === '⏸') {
    fireworks.setPaused(false);
  }
});

applyWish(wish);
fireworks.start();
updateCountdown();
window.setInterval(updateCountdown, 250);
