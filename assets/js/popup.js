/*!
 * 小熊加速器 — 全站广告弹窗
 * 行为：每次打开页面 / 每次刷新都会弹出（不写 localStorage、不写 cookie、不做频次限制）
 * SEO：弹窗由 JS 注入，不出现在首屏 HTML 中，避免被判定为遮挡内容的插页式广告；
 *     图片 lazy 加载、链接带 rel="sponsored noopener noreferrer"、带「广告」标识。
 */
(function () {
  'use strict';

  var AD_HREF = 'https://189.24.66.76/register?aff=DjVQGjJK';
  var AD_IMG = 'https://free.picui.cn/free/2026/06/05/6a229370bf0c1.png';
  var SHOW_DELAY = 700;   // 页面加载后延迟出现，先让主体内容上屏（Core Web Vitals 友好）
  var INJECT_DELAY = 60;  // 尽早注入 DOM，图片可以提前预取

  var mask = null;
  var lastFocused = null;

  /* 弹窗 HTML —— 与需求给定的结构保持一致 */
  function buildMarkup() {
    var wrap = document.createElement('div');
    wrap.className = 'popup-mask';
    wrap.id = 'adPopup';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<div class="popup-content" role="document" aria-modal="true" aria-labelledby="popup-title" aria-describedby="popup-foot">' +
        '<button class="popup-close" type="button" aria-label="关闭广告">×</button>' +
        '<span class="popup-ad-label">广告</span>' +
        '<div class="popup-stack">' +
          '<a class="popup-link" href="' + AD_HREF + '" target="_blank" rel="sponsored noopener noreferrer">' +
            '<p class="popup-title" id="popup-title">Clash 机场推荐</p>' +
            '<img class="popup-image" src="' + AD_IMG + '" alt="Clash 机场推荐广告" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="900" height="600">' +
          '</a>' +
          '<div class="popup-shop-wrap">' +
            '<a class="popup-shop-btn" href="' + AD_HREF + '" target="_blank" rel="sponsored noopener noreferrer" aria-label="打开加速器下载页面">加速器下载</a>' +
          '</div>' +
        '</div>' +
        '<p class="popup-foot" id="popup-foot">广告内容由第三方提供，与本站服务无隶属关系。</p>' +
      '</div>';
    return wrap;
  }

  function open() {
    if (!mask) return;
    lastFocused = document.activeElement;
    mask.classList.add('is-open');
    document.body.classList.add('popup-open');
    var btn = mask.querySelector('.popup-close');
    if (btn) {
      window.setTimeout(function () {
        try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
      }, 120);
    }
  }

  function close() {
    if (!mask || !mask.classList.contains('is-open')) return;
    mask.classList.remove('is-open');
    document.body.classList.remove('popup-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) { lastFocused.focus(); }
    }
    // 关闭后保留遮罩节点，但让屏幕阅读器与点击都跳过它
    mask.setAttribute('aria-hidden', 'true');
  }

  function bind() {
    var btn = mask.querySelector('.popup-close');
    if (btn) btn.addEventListener('click', close);

    // ESC 关闭
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') close();
    });

    // 点击半透明遮罩空白处也可关闭（不影响广告主按钮点击）
    mask.addEventListener('mousedown', function (e) {
      if (e.target === mask) close();
    });

    // 焦点收束在弹窗内，避免 Tab 跑到背景
    mask.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusables = mask.querySelectorAll('button, a[href]');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    });

    // 广告链接近入页面时预热 DNS/TLS，点击更快（可选，失败静默）
    var warm = document.createElement('link');
    warm.rel = 'preconnect';
    warm.href = 'https://189.24.66.76';
    warm.crossOrigin = '';
    document.head.appendChild(warm);
  }

  function init() {
    if (document.getElementById('adPopup')) return;
    mask = buildMarkup();
    document.body.appendChild(mask);
    bind();
    // 每次加载 / 刷新都会走到这里 —— 不做任何「已看过」判断
    window.setTimeout(open, SHOW_DELAY);
    // 从 bfcache 返回时也重新弹一次
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) window.setTimeout(open, 350);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { window.setTimeout(init, INJECT_DELAY); });
  } else {
    window.setTimeout(init, INJECT_DELAY);
  }
})();
