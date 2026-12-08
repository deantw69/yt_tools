// 首頁：滑鼠移到影片卡時，縮圖左上角出現 ×，按下等同「⋮」→「不感興趣」。
(() => {
  'use strict';

  const BTN_CLASS = 'ytt-not-interested';
  const HIDE_MENU_CLASS = 'ytt-hide-menu';
  const CARD_SEL = 'ytd-rich-item-renderer';
  const MENU_BTN_SEL = '.ytLockupMetadataViewModelMenuButton button, .shortsLockupViewModelHostOutsideMetadataMenu button, #menu button';
  const OPTION_SEL = 'yt-list-item-view-model, ytd-menu-service-item-renderer';
  // 選單項目沒有語系無關的識別，只能比對文字
  const LABELS = new Set(['不感興趣', '不感兴趣', 'Not interested', '興味なし', '관심 없음']);
  const WAIT_MS = 2000;

  const isHome = () => location.pathname === '/';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function findOption() {
    for (const dd of document.querySelectorAll('ytd-popup-container tp-yt-iron-dropdown')) {
      if (getComputedStyle(dd).display === 'none') continue;
      for (const opt of dd.querySelectorAll(OPTION_SEL)) {
        if (LABELS.has(opt.textContent.trim())) return opt.querySelector('button, tp-yt-paper-item') ?? opt;
      }
    }
    return null;
  }

  // 模擬點「⋮」再點「不感興趣」，選單在過程中隱藏不閃現；之後的「復原」由 YouTube 自己處理
  async function dismiss(card) {
    const menuBtn = card.querySelector(MENU_BTN_SEL);
    if (!menuBtn) return;
    const root = document.documentElement;
    root.classList.add(HIDE_MENU_CLASS);
    try {
      menuBtn.click();
      let option = null;
      for (let t = 0; t < WAIT_MS && !(option = findOption()); t += 50) await sleep(50);
      if (option) {
        option.click();
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        console.warn('[YT Tools] 選單裡找不到「不感興趣」');
      }
    } finally {
      // 等選單關閉動畫跑完再恢復顯示
      setTimeout(() => root.classList.remove(HIDE_MENU_CLASS), 300);
    }
  }

  const thumbOf = (card) => card.querySelector('a.ytLockupViewModelContentImage, a.reel-item-endpoint');
  const eligible = (card) => !!(card.querySelector(MENU_BTN_SEL) && thumbOf(card));

  // 滑鼠停留時 YouTube 會在卡片上疊一層預覽播放器（ytd-app > #video-preview），
  // 按鈕放卡片裡會被蓋住，所以改成單一浮動按鈕放在 body，疊在縮圖左上角
  let btn = null;
  let current = null;

  function getButton() {
    if (btn) return btn;
    btn = document.createElement('button');
    btn.className = BTN_CLASS;
    btn.textContent = '✕';
    btn.title = '不感興趣';
    btn.hidden = true;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const card = current;
      hide();
      if (card) dismiss(card);
    });
    document.body.append(btn);
    return btn;
  }

  function show(card) {
    const r = thumbOf(card).getBoundingClientRect();
    const b = getButton();
    b.style.left = `${r.left + 8}px`;
    b.style.top = `${r.top + 8}px`;
    b.hidden = false;
    current = card;
  }

  function hide() {
    if (btn) btn.hidden = true;
    current = null;
  }

  document.addEventListener('mouseover', (e) => {
    const t = e.target;
    if (!isHome() || !(t instanceof Element)) return hide();
    if (btn?.contains(t)) return;
    const card = t.closest(CARD_SEL);
    if (card && eligible(card)) return show(card);
    // 移到預覽播放器上仍算同一張卡
    if (current && t.closest('ytd-video-preview')) return show(current);
    hide();
  });
  window.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('yt-navigate-start', hide);
})();
