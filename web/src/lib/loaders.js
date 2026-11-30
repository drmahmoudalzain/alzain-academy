// واجهة مختصرة لشاشات التحميل السياقية المعرّفة في public/js/loaders.js
// تعمل بأمان إذا لم يتم تحميل المكتبة العامة لأي سبب.

const api = () => (typeof window !== "undefined" ? window.AlZainLoaders : null);

export function show(type, options) {
  api()?.show(type, options);
}

export function hide() {
  api()?.hide();
}

export function flash(type, options, ms) {
  api()?.flash(type, options, ms);
}

export function run(type, options, task) {
  const helper = api();
  if (!helper) return Promise.resolve().then(task);
  return helper.run(type, options, task);
}

export function inline(type, options, fallback = "") {
  const helper = api();
  return helper ? helper.inline(type, options) : fallback;
}

export function success(message) {
  api()?.success(message);
}

export function error(message) {
  api()?.error(message);
}
