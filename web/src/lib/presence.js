// CORE-06 — ربط الحضور الذكي (heartbeat) بصفحة المحاضرة.
// يُرسل نبضاً دورياً فقط أثناء ظهور الصفحة، ويتوقف عند المغادرة أو الإيقاف.

export const HEARTBEAT_MS = 60_000;
export const HEARTBEAT_RPC = "student_lecture_presence_heartbeat";

/**
 * يبدأ إرسال النبضات. يعيد دالة إيقاف.
 *
 * @param {number|string} lectureId
 * @param {(fn:string, params:object)=>Promise<any>} callFn
 * @param {{ intervalMs?: number, isHidden?: ()=>boolean, setIntervalFn?: Function, clearIntervalFn?: Function, addListener?: Function, removeListener?: Function }} options
 */
export function startHeartbeat(lectureId, callFn, options = {}) {
  const intervalMs = options.intervalMs ?? HEARTBEAT_MS;
  const seconds = Math.round(intervalMs / 1000);
  const isHidden =
    options.isHidden ??
    (() => typeof document !== "undefined" && document.hidden);
  const setIntervalFn = options.setIntervalFn ?? setInterval;
  const clearIntervalFn = options.clearIntervalFn ?? clearInterval;
  const addListener =
    options.addListener ??
    (typeof document !== "undefined" ? document.addEventListener.bind(document) : undefined);
  const removeListener =
    options.removeListener ??
    (typeof document !== "undefined" ? document.removeEventListener.bind(document) : undefined);
  const onResult = options.onResult;

  let stopped = false;
  let timer = null;

  const tick = async () => {
    if (stopped) return;
    if (isHidden()) return; // لا يُحسب الوقت والصفحة مخفية
    try {
      const result = await callFn(HEARTBEAT_RPC, {
        p_lecture_id: lectureId,
        p_seconds: seconds,
      });
      onResult?.(result);
    } catch {
      // فشل نبضة واحدة لا يوقف العد ولا يُظهر خطأ للطالب.
    }
  };

  const onVisibility = () => {
    if (stopped || isHidden()) return;
    void tick(); // عند العودة للصفحة، أرسل نبضة فورية
  };

  timer = setIntervalFn(tick, intervalMs);
  addListener?.("visibilitychange", onVisibility);

  return function stopHeartbeat() {
    if (stopped) return;
    stopped = true;
    if (timer !== null) clearIntervalFn(timer);
    timer = null;
    removeListener?.("visibilitychange", onVisibility);
  };
}
