/* Al-Zain Academy - loading screen controller (global helper) */
(function () {
  'use strict';

  var TEMPLATES = {"splash":"<div class=\"splash-main\">\n              <div class=\"splash-emblem\">\n                <svg viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M32 6v46\" />\n                  <path d=\"M20 52h24\" />\n                  <circle cx=\"32\" cy=\"10\" r=\"3\" fill=\"currentColor\" stroke=\"none\" />\n                  <path d=\"M10 18h44\" />\n                  <path d=\"M10 18L4 32h12L10 18z\" />\n                  <path d=\"M54 18L48 32h12L54 18z\" />\n                  <path d=\"M4 32a6 6 0 0 0 12 0\" />\n                  <path d=\"M48 32a6 6 0 0 0 12 0\" />\n                </svg>\n              </div>\n              <div class=\"splash-title\">أكاديمية آل الزين</div>\n              <div class=\"splash-subtitle\">للعلوم القانونية والعدلية</div>\n              <div class=\"splash-progress\"></div>\n              <div class=\"splash-loading-text\">\n                جارٍ التحميل<span>.</span><span>.</span><span>.</span>\n              </div>\n            </div>","auth":"<div class=\"auth-loader\">\n              <div class=\"auth-scene\">\n                <div class=\"auth-ring\"></div>\n                <div class=\"auth-fingerprint\">\n                  <svg viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n                    <path d=\"M32 12c-9 0-16 7-16 16v6c0 3 1 5 2 7\" />\n                    <path d=\"M32 18c-6 0-10 4-10 10v8c0 2 1 4 2 6\" />\n                    <path d=\"M32 24c-3 0-4 2-4 5v10c0 2 1 3 1 4\" />\n                    <path d=\"M32 12c9 0 16 7 16 16v6c0 3-1 5-2 7\" />\n                    <path d=\"M32 18c6 0 10 4 10 10v8c0 2-1 4-2 6\" />\n                    <path d=\"M32 24c3 0 4 2 4 5v10c0 2-1 3-1 4\" />\n                    <path d=\"M26 44c1 3 3 6 6 7\" />\n                    <path d=\"M38 44c-1 3-3 6-6 7\" />\n                  </svg>\n                  <div class=\"auth-scan-line\"></div>\n                </div>\n              </div>\n              <div class=\"auth-title\">جارٍ التحقق من هويتك</div>\n              <div class=\"auth-subtitle\">Secure Authentication</div>\n              <div class=\"auth-steps\">\n                <div class=\"auth-step active\"></div>\n                <div class=\"auth-step active\"></div>\n                <div class=\"auth-step\"></div>\n              </div>\n            </div>","video":"<div class=\"video-loader\">\n              <div class=\"video-screen\">\n                <div class=\"video-play-icon\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\">\n                    <path d=\"M8 5v14l11-7z\" />\n                  </svg>\n                </div>\n                <div class=\"video-buffering-bar\"></div>\n              </div>\n              <div class=\"video-film-strip\">\n                <div class=\"video-film-frame active\"></div>\n                <div class=\"video-film-frame active\"></div>\n                <div class=\"video-film-frame active\"></div>\n                <div class=\"video-film-frame\"></div>\n                <div class=\"video-film-frame\"></div>\n                <div class=\"video-film-frame\"></div>\n                <div class=\"video-film-frame\"></div>\n              </div>\n              <div class=\"video-text\">جارٍ تحميل المحاضرة</div>\n              <div class=\"video-quality\">\n                <span class=\"video-quality-dot\"></span>\n                جودة HD • 1080p\n              </div>\n            </div>","book":"<div class=\"book-loader\">\n              <div class=\"book\">\n                <div class=\"book-page left\"></div>\n                <div class=\"book-page right\"></div>\n                <div class=\"book-spine\"></div>\n                <div class=\"book-shadow\"></div>\n              </div>\n              <div class=\"book-loader-text\">جارٍ تحميل المرجع</div>\n              <div class=\"book-loader-bar\"></div>\n            </div>","law":"<div class=\"law-loader\">\n              <div class=\"law-pediment\"></div>\n              <div class=\"law-scene\">\n                <div class=\"law-column\"></div>\n                <div class=\"law-column\"></div>\n                <div class=\"law-column\"></div>\n                <div class=\"law-column\"></div>\n                <div class=\"law-column\"></div>\n              </div>\n              <div class=\"law-text\">جارٍ تحميل القانون</div>\n              <div class=\"law-subtext\">Loading Legal Document</div>\n            </div>","report":"<div class=\"report-loader\">\n              <div class=\"report-doc\">\n                <div class=\"report-scan\"></div>\n                <div class=\"report-stamp\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n                    <path d=\"M20 6L9 17l-5-5\" />\n                  </svg>\n                </div>\n              </div>\n              <div class=\"report-text\">جارٍ إنشاء التقرير</div>\n              <div class=\"report-steps\">\n                <div class=\"report-step completed\">\n                  <span class=\"report-step-dot\"></span>\n                  جمع البيانات\n                </div>\n                <div class=\"report-step current\">\n                  <span class=\"report-step-dot\"></span>\n                  المعالجة\n                </div>\n                <div class=\"report-step\">\n                  <span class=\"report-step-dot\"></span>\n                  التنسيق\n                </div>\n              </div>\n            </div>","skeleton-cards":"<div class=\"skeleton-loader\">\n              <div class=\"skeleton-card\">\n                <div class=\"skeleton-avatar\"></div>\n                <div class=\"skeleton-lines\">\n                  <div class=\"skeleton-line medium\"></div>\n                  <div class=\"skeleton-line short\"></div>\n                </div>\n              </div>\n              <div class=\"skeleton-card\">\n                <div class=\"skeleton-avatar\"></div>\n                <div class=\"skeleton-lines\">\n                  <div class=\"skeleton-line medium\"></div>\n                  <div class=\"skeleton-line short\"></div>\n                </div>\n              </div>\n              <div class=\"skeleton-card\">\n                <div class=\"skeleton-avatar\"></div>\n                <div class=\"skeleton-lines\">\n                  <div class=\"skeleton-line medium\"></div>\n                  <div class=\"skeleton-line short\"></div>\n                </div>\n              </div>\n            </div>","skeleton-table":"<div class=\"skeleton-table\">\n              <div class=\"skeleton-table-row\">\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n              </div>\n              <div class=\"skeleton-table-row\">\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n              </div>\n              <div class=\"skeleton-table-row\">\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n              </div>\n              <div class=\"skeleton-table-row\">\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n                <div class=\"skeleton-table-cell\"></div>\n              </div>\n            </div>","search":"<div class=\"search-loader\">\n              <div class=\"search-scene\">\n                <div class=\"search-ring\"></div>\n                <div class=\"search-dots\">\n                  <div class=\"search-dot\"></div>\n                  <div class=\"search-dot\"></div>\n                  <div class=\"search-dot\"></div>\n                  <div class=\"search-dot\"></div>\n                </div>\n                <svg class=\"search-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <circle cx=\"11\" cy=\"11\" r=\"8\" />\n                  <path d=\"M21 21l-4.35-4.35\" />\n                </svg>\n              </div>\n              <div class=\"search-text\">جارٍ البحث</div>\n              <div class=\"search-hint\">البحث في آلاف المراجع</div>\n            </div>","exam":"<div class=\"gavel-loader\">\n              <div class=\"gavel-scene\">\n                <div class=\"gavel\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                    <path d=\"M14 4l6 6-8.5 8.5L5 12z\" />\n                    <path d=\"M2 22l6-6\" />\n                  </svg>\n                </div>\n                <div class=\"gavel-strike-dots\"></div>\n                <div class=\"gavel-base\"></div>\n              </div>\n              <div class=\"gavel-text\">جارٍ تجهيز الاختبار</div>\n              <div class=\"gavel-subtext\">Preparing Exam</div>\n            </div>","save":"<div class=\"ink-loader\">\n              <div class=\"ink-scene\">\n                <div class=\"ink-page\"></div>\n                <div class=\"ink-drop\"></div>\n                <div class=\"ink-drop-ripple\"></div>\n              </div>\n              <div class=\"ink-text\">جارٍ حفظ الإجابة<span>.</span><span>.</span><span>.</span></div>\n            </div>","upload":"<div class=\"upload-loader\">\n              <div class=\"upload-file\">\n                <div class=\"upload-file-icon\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                    <path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\" />\n                    <path d=\"M14 2v6h6\" />\n                  </svg>\n                </div>\n                <div class=\"upload-file-info\">\n                  <div class=\"upload-file-name\">واجب-البحث.pdf</div>\n                  <div class=\"upload-file-size\">2.4 MB</div>\n                </div>\n              </div>\n              <div class=\"upload-progress-wrap\">\n                <div class=\"upload-progress-header\">\n                  <span class=\"upload-progress-label\">جارٍ الرفع</span>\n                  <span class=\"upload-progress-value\">68%</span>\n                </div>\n                <div class=\"upload-progress-bar\">\n                  <div class=\"upload-progress-fill\"></div>\n                </div>\n              </div>\n            </div>","ai":"<div class=\"ai-loader\">\n              <svg class=\"neural-svg\" viewBox=\"0 0 140 100\">\n                <line x1=\"30\" y1=\"30\" x2=\"70\" y2=\"50\" />\n                <line x1=\"30\" y1=\"50\" x2=\"70\" y2=\"50\" />\n                <line x1=\"30\" y1=\"70\" x2=\"70\" y2=\"50\" />\n                <line x1=\"70\" y1=\"50\" x2=\"110\" y2=\"30\" />\n                <line x1=\"70\" y1=\"50\" x2=\"110\" y2=\"50\" />\n                <line x1=\"70\" y1=\"50\" x2=\"110\" y2=\"70\" />\n                <circle cx=\"30\" cy=\"30\" r=\"5\" />\n                <circle cx=\"30\" cy=\"50\" r=\"5\" />\n                <circle cx=\"30\" cy=\"70\" r=\"5\" />\n                <circle cx=\"70\" cy=\"50\" r=\"6\" />\n                <circle cx=\"110\" cy=\"30\" r=\"5\" />\n                <circle cx=\"110\" cy=\"50\" r=\"5\" />\n                <circle cx=\"110\" cy=\"70\" r=\"5\" />\n              </svg>\n              <div class=\"ai-text\">المساعد الذكي يفكّر</div>\n              <div class=\"ai-thinking-dots\">\n                <span></span><span></span><span></span>\n              </div>\n            </div>","circular":"<div class=\"circular-loader\">\n              <div class=\"circular-outer\">\n                <svg class=\"circular-svg\" viewBox=\"0 0 90 90\">\n                  <defs>\n                    <linearGradient id=\"goldGrad\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n                      <stop offset=\"0%\" stop-color=\"#D4A017\" />\n                      <stop offset=\"100%\" stop-color=\"#F5D76E\" />\n                    </linearGradient>\n                  </defs>\n                  <circle class=\"circular-track\" cx=\"45\" cy=\"45\" r=\"39\" />\n                  <circle class=\"circular-progress\" cx=\"45\" cy=\"45\" r=\"39\" />\n                </svg>\n                <div class=\"circular-percentage\">75%</div>\n              </div>\n              <div class=\"circular-text\">جارٍ التحميل</div>\n            </div>","dots":"<div class=\"dots-loader\">\n              <div class=\"dots-container\">\n                <div class=\"dot\"></div>\n                <div class=\"dot\"></div>\n                <div class=\"dot\"></div>\n              </div>\n              <div class=\"dots-text\">جارٍ المعالجة</div>\n            </div>","success":"<div class=\"success-loader\">\n              <div class=\"success-ripple\"></div>\n              <div class=\"success-icon\">\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M20 6L9 17l-5-5\" />\n                </svg>\n              </div>\n              <div class=\"success-title\">تم بنجاح!</div>\n              <div class=\"success-text\">تمت العملية بنجاح</div>\n            </div>","error":"<div class=\"error-loader\">\n              <div class=\"error-icon\">\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M18 6L6 18M6 6l12 12\" />\n                </svg>\n              </div>\n              <div class=\"error-title\">حدث خطأ</div>\n              <div class=\"error-text\">يرجى المحاولة مرة أخرى</div>\n            </div>"};

  var ALIASES = {
    'login': 'auth', 'identity': 'auth', 'lecture': 'video',
    'reference': 'book', 'legal': 'law',
    'students': 'skeleton-cards', 'grades': 'skeleton-table',
    'gavel': 'exam', 'ink': 'save', 'neural': 'ai',
    'general': 'circular', 'quick': 'dots'
  };

  var SLOTS = {
    splash: [['splash-title', 'title'], ['splash-subtitle', 'subtitle']],
    auth: [['auth-title', 'title'], ['auth-subtitle', 'subtitle']],
    video: [['video-text', 'title'], ['video-quality', 'subtitle']],
    book: [['book-loader-text', 'title']],
    law: [['law-text', 'title'], ['law-subtext', 'subtitle']],
    report: [['report-text', 'title']],
    'skeleton-cards': [],
    'skeleton-table': [],
    search: [['search-text', 'title'], ['search-hint', 'subtitle']],
    exam: [['gavel-text', 'title'], ['gavel-subtext', 'subtitle']],
    save: [['ink-text', 'title']],
    upload: [['upload-progress-label', 'title'], ['upload-file-name', 'subtitle']],
    ai: [['ai-text', 'title']],
    circular: [['circular-text', 'title'], ['circular-percentage', 'subtitle']],
    dots: [['dots-text', 'title']],
    success: [['success-title', 'title'], ['success-text', 'subtitle']],
    error: [['error-title', 'title'], ['error-text', 'subtitle']]
  };

  var root = null;
  var removeTimer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setText(html, className, value) {
    if (value == null) return html;
    var re = new RegExp('(<[^>]+class="[^"]*\b' + className + '\b[^"]*"[^>]*>)([\s\S]*?)(<\/[^>]+>)', 'i');
    return html.replace(re, function (all, open, inner, close) {
      return open + esc(value) + close;
    });
  }

  function resolve(type) {
    var key = ALIASES[type] || type;
    if (!TEMPLATES[key]) key = 'circular';
    return key;
  }

  function markup(type, options) {
    var key = resolve(type);
    var html = TEMPLATES[key];
    var opts = options || {};
    (SLOTS[key] || []).forEach(function (slot) {
      html = setText(html, slot[0], opts[slot[1]]);
    });
    return html;
  }

  function hide() {
    if (!root) return;
    var el = root;
    root = null;
    clearTimeout(removeTimer);
    el.removeAttribute('id');
    el.setAttribute('aria-hidden', 'true');
    el.classList.add('az-loader-root--hide');
    removeTimer = setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 400);
  }

  function show(type, options) {
    hide();
    var el = document.createElement('div');
    el.id = 'az-loader-root';
    el.className = 'az-loader-root';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = markup(type, options);
    (document.body || document.documentElement).appendChild(el);
    root = el;
    return el;
  }

  function flash(type, options, ms) {
    show(type, options);
    setTimeout(hide, Math.max(300, Number(ms) || 1200));
    return root;
  }

  function run(type, options, task) {
    show(type, options);
    return Promise.resolve().then(task).then(function (result) {
      hide();
      return result;
    }, function (err) {
      hide();
      throw err;
    });
  }

  function inline(type, options) {
    return '<div class="az-ld-inline">' + markup(type, options) + '</div>';
  }

  function success(message) {
    return flash('success', { title: message || 'تم بنجاح!', subtitle: 'تمت العملية بنجاح' }, 1400);
  }

  function error(message) {
    return flash('error', { title: message || 'حدث خطأ', subtitle: 'يرجى المحاولة مرة أخرى' }, 1800);
  }

  window.AlZainLoaders = Object.freeze({
    show: show,
    hide: hide,
    flash: flash,
    run: run,
    inline: inline,
    success: success,
    error: error,
    types: Object.keys(TEMPLATES)
  });
})();
