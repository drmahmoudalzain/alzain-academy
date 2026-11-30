import { setPendingPreset, takeMount, beginSoftNav, endSoftNav, isSoftNav } from "./page-registry.js";
import { disposeAll } from "./lifecycle.js";
import { routeProgress } from "./loading.js";
import { initNavHistory, recordNavigation, syncNavHistory } from "./nav-history.js";

export { beginSoftNav, endSoftNav, isSoftNav };

let started = false;
let navCount = 0;
const progress = routeProgress();

// صفحات ذات حالة خاصة (حفظ مؤجّل / مؤقتات / تحذير مغادرة) تبقى بتنقّل كامل.
// الصفحات خارج /pages/ (الدليل، الرئيسية، إعداد الدخول...) ليست صفحات SPA ذات boot.
function isExcluded(url) {
  if (!/(^|\/)pages\//.test(url.pathname)) return true;
  return /login\.html$/.test(url.pathname) || /(^|\/)pages\/student\/exam\.html$/.test(url.pathname);
}

function canIntercept(url, allowSame = false) {
  if (url.origin !== location.origin) return false;
  if (isExcluded(url) || isExcluded(location)) return false;
  if (!allowSame && url.pathname === location.pathname && url.search === location.search) return false;
  return /\.(html|php)$/.test(url.pathname) || url.pathname.endsWith("/");
}

function addStyles(doc, baseUrl) {
  const existing = [...document.querySelectorAll('link[rel="stylesheet"][href]')].map((link) =>
    new URL(link.href, location.href).href,
  );
  const pending = [];
  doc.querySelectorAll('link[rel="stylesheet"][href]').forEach((link) => {
    const href = new URL(link.getAttribute("href"), baseUrl).href;
    if (existing.includes(href)) return;
    const node = document.createElement("link");
    node.rel = "stylesheet";
    node.href = href;
    pending.push(
      new Promise((resolve) => {
        node.addEventListener("load", resolve, { once: true });
        node.addEventListener("error", resolve, { once: true });
        setTimeout(resolve, 1500);
      }),
    );
    document.head.appendChild(node);
    existing.push(href);
  });
  return Promise.all(pending);
}

async function navigate(url, push, restoreScroll = 0) {
  let done = false;
  const href = `${url.pathname}${url.search}${url.hash}`;
  try {
    try { window.AlZainLoaders?.hide?.(); } catch {}
    beginSoftNav();
    progress.start();
    const response = await fetch(`${url.pathname}${url.search}`, {
      headers: { "X-Requested-With": "fetch" },
    });
    if (!response.ok) throw new Error(`fetch ${response.status}`);

    const html = await response.text();
    const target = new DOMParser().parseFromString(html, "text/html");
    const script = target.querySelector('script[type="module"][src]');
    if (!script) throw new Error("no page module in target HTML");

    const preset = target.getElementById("content")?.innerHTML || "";
    await addStyles(target, url);
    if (push) {
      recordNavigation(href, window.scrollY);
      history.pushState({ soft: true }, "", href);
    }
    if (target.title) document.title = target.title;
    setPendingPreset(preset);

    // استيراد بعنوان مختلف في كل مرة كي تُعاد تهيئة حالة وحدة الصفحة.
    const src = new URL(script.getAttribute("src"), url).href;
    const moduleUrl = `${src}${src.includes("?") ? "&" : "?"}nav=${++navCount}`;
    // نظّف الصفحة القديمة قبل استيراد الجديدة؛ التسجيلات على مستوى الوحدة
    // يجب أن تبقى للصفحة القادمة، لذلك لا تُنظَّف داخل mount().
    disposeAll();
    await import(moduleUrl);

    const mount = takeMount(url.pathname);
    if (typeof mount !== "function") throw new Error("page did not register a mount");
    await mount();
    done = true;
    window.scrollTo({ top: restoreScroll, behavior: "instant" });
  } catch (err) {
    console.warn("soft navigation failed, falling back", err);
  } finally {
    try { window.AlZainLoaders?.hide?.(); } catch {}
    progress.end();
    endSoftNav();
  }
  if (!done) {
    if (push) location.replace(url.href);
    else location.assign(url.href);
  }
}

export function initNavigator() {
  if (started) return;
  started = true;
  initNavHistory();
  try {
    history.scrollRestoration = "manual";
  } catch {
    // المتصفح لا يدعم التحكم اليدوي في التمرير.
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.("a[href]");
    if (!anchor || anchor.target && anchor.target !== "_self" || anchor.hasAttribute("download")) return;
    if (anchor.dataset.noSoft !== undefined || anchor.getAttribute("rel") === "external") return;
    const url = new URL(anchor.getAttribute("href"), location.href);
    if (!canIntercept(url)) return;
    event.preventDefault();
    void navigate(url, true);
  });

  window.addEventListener("popstate", () => {
    const url = new URL(location.href);
    const scrollY = syncNavHistory(`${url.pathname}${url.search}${url.hash}`);
    if (!canIntercept(url, true)) {
      location.reload();
      return;
    }
    void navigate(url, false, scrollY);
  });
}
