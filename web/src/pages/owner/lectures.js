import { boot } from "../../lib/portal.js";
import { supabase } from "../../lib/supabase.js";
import { call } from "../../lib/api.js";
import { esc, fmtDateTime, fmtNum } from "../../lib/fmt.js";
import { icon } from "../../lib/icons.js";
import { p } from "../../lib/base.js";

const $ = (id) => document.getElementById(id);

let allLectures = [];
let courses = [];
let searchQuery = "";

const TYPE = {
  direct: { label: "مباشر", badge: "ui-pill--brand" },
  online: { label: "أونلاين", badge: "ui-pill--gold" },
  recorded: { label: "مسجل", badge: "ui-pill--muted" },
};

const STATUS = {
  scheduled: { label: "مجدولة", badge: "ui-pill--brand" },
  live: { label: "مباشرة الآن", badge: "ui-pill--ok" },
  ended: { label: "منتهية", badge: "ui-pill--muted" },
  cancelled: { label: "ملغاة", badge: "ui-pill--danger" },
  draft: { label: "مسودة", badge: "ui-pill--warn" },
};

function emptyState(title, text, icoName = "lectures") {
  return `<div class="ui-empty" role="status">
    <span class="ui-empty-icon">${icon(icoName)}</span>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>
  </div>`;
}

function summaryCard(label, value, icoName, tone) {
  return `<div class="ui-stat ui-stat--${tone}">
    <span class="ui-stat-icon">${icon(icoName)}</span>
    <span class="ui-stat-body">
      <span class="ui-stat-value">${fmtNum(value)}</span>
      <span class="ui-stat-label">${esc(label)}</span>
    </span>
  </div>`;
}

function renderSummary() {
  const open = allLectures.filter((lecture) => lecture.attendance_open).length;
  const live = allLectures.filter((lecture) => lecture.status === "live").length;
  const upcoming = allLectures.filter((lecture) => {
    if (!lecture.scheduled_at || lecture.status === "ended" || lecture.status === "cancelled") return false;
    return new Date(lecture.scheduled_at).getTime() >= Date.now();
  }).length;

  $("olSummary").innerHTML = [
    summaryCard("إجمالي المحاضرات", allLectures.length, "lectures", "navy"),
    summaryCard("مباشرة الآن", live, "video", "ok"),
    summaryCard("قادمة", upcoming, "calendar", "gold"),
    summaryCard("التحضير مفتوح", open, "checks", "ok"),
  ].join("");

  $("olIntro").textContent = allLectures.length
    ? `${fmtNum(allLectures.length)} محاضرة: ${fmtNum(upcoming)} قادمة، ${fmtNum(live)} مباشرة، و${fmtNum(open)} تحضير مفتوح.`
    : "عرض وإضافة محاضرات المقررات.";
}

async function loadCourses() {
  const { data } = await supabase.from("courses").select("id, title, code").order("title");
  courses = Array.isArray(data) ? data : [];
  const courseOpts = courses.map((c) => `<option value="${c.id}">${esc(c.code || "")} — ${esc(c.title || "")}</option>`).join("");
  $("olCourse").innerHTML = `<option value="">كل المقررات</option>` + courseOpts;
  $("olFormCourse").innerHTML = courseOpts || `<option value="">لا يوجد</option>`;
}

function render() {
  const courseId = $("olCourse").value;
  const type = $("olType").value;
  const attendance = $("olAttendance").value;
  const q = searchQuery.trim().toLowerCase();
  const list = allLectures.filter((l) => {
    if (courseId && String(l.course_id) !== courseId) return false;
    if (type !== "all" && l.lecture_type !== type) return false;
    if (attendance === "open" && !l.attendance_open) return false;
    if (attendance === "closed" && l.attendance_open) return false;
    if (q) {
      const course = courses.find((c) => c.id === l.course_id);
      const hay = `${l.title || ""} ${course?.title || ""} ${course?.code || ""} ${l.lecture_type || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $("olCount").textContent = `${fmtNum(list.length)} / ${fmtNum(allLectures.length)}`;
  if (!list.length) {
    $("olTable").innerHTML = emptyState("لا توجد محاضرات", "جرّب تغيير البحث أو التصفية الحالية.");
    return;
  }

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const rows = list.map((l) => {
    const course = courseMap.get(l.course_id);
    const typeMeta = TYPE[l.lecture_type] || { label: l.lecture_type || "—", badge: "ui-pill--muted" };
    const statusMeta = STATUS[l.status] || { label: l.status || "—", badge: "ui-pill--muted" };
    const attendanceOpen = !!l.attendance_open;
    return `
    <tr>
      <td data-label="المحاضرة" data-primary>
        <div class="ol-lecture">
          <strong>${esc(l.title || "—")}</strong>
          <span class="ol-lecture-course">${esc(course?.code || "—")} · ${esc(course?.title || "—")}</span>
        </div>
      </td>
      <td data-label="النوع"><span class="ui-pill ${typeMeta.badge}">${esc(typeMeta.label)}</span></td>
      <td data-label="الموعد">${l.scheduled_at ? fmtDateTime(l.scheduled_at) : "—"}</td>
      <td data-label="المدة">${l.duration_min || "—"} دقيقة</td>
      <td data-label="الحالة"><span class="ui-pill ${statusMeta.badge}">${esc(statusMeta.label)}</span></td>
      <td data-label="التحضير"><span class="ui-pill ${attendanceOpen ? "ui-pill--ok" : "ui-pill--muted"}">${attendanceOpen ? "مفتوح" : "مغلق"}</span></td>
      <td data-label="الإجراءات">
        <div class="od-btn-group ol-actions">
          <button class="od-btn od-btn--small od-btn--ghost" data-action="manage" data-id="${l.id}">${icon("edit")} إدارة</button>
        </div>
      </td>
    </tr>`;
  }).join("");

  $("olTable").innerHTML = `<div class="od-table-wrap ol-table-wrap"><table class="od-table ol-table">
    <thead><tr><th>المحاضرة</th><th>النوع</th><th>الموعد</th><th>المدة</th><th>الحالة</th><th>التحضير</th><th>إجراءات</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;

  $("olTable").querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.action !== "manage") return;
      const id = Number(btn.dataset.id);
      location.assign(`${p("pages/owner/lecture-manage.html")}?id=${id}`);
    });
  });
}

async function reload() {
  $("olSummary").innerHTML = Array.from(
    { length: 4 },
    () => '<div class="od-skeleton ol-skeleton-stat" aria-hidden="true"></div>',
  ).join("");
  $("olCount").textContent = "—";
  $("olTable").innerHTML = `<div class="od-skeleton od-skeleton-row" aria-hidden="true"></div>`.repeat(5);
  // Owner can read lectures table (includes attendance_open); fallback to public view.
  const { data, error } = await supabase.from("lectures").select("id, course_id, title, lecture_type, scheduled_at, duration_min, status, attendance_open").order("scheduled_at", { ascending: false });
  if (error) {
    const r2 = await supabase.from("lectures_public").select("id, course_id, title, lecture_type, scheduled_at, duration_min, status").order("scheduled_at", { ascending: false });
    if (r2.error) {
      $("olSummary").innerHTML = "";
      $("olTable").innerHTML = emptyState("تعذّر تحميل المحاضرات", r2.error.message || "");
      return;
    }
    allLectures = Array.isArray(r2.data) ? r2.data : [];
  } else {
    allLectures = Array.isArray(data) ? data : [];
  }
  renderSummary();
  render();
}

boot({
  portal: "owner",
  title: "المحاضرات",
  render: async () => {
    if ($("olSubmitBtn")) $("olSubmitBtn").innerHTML = `<span class="od-btn-spinner"></span>${icon("check")} حفظ`;
    if ($("olNewBtn")) $("olNewBtn").innerHTML = `${icon("plus")} إضافة محاضرة`;
    await loadCourses();
    await reload();
    $("olCourse").addEventListener("change", render);
    $("olType").addEventListener("change", render);
    $("olAttendance").addEventListener("change", render);
    const olSearch = $("olSearch");
    if (olSearch) olSearch.addEventListener("input", (e) => { searchQuery = e.target.value || ""; render(); });
    $("olNewBtn").addEventListener("click", () => { $("olFormPanel").hidden = false; });
    $("olCancel").addEventListener("click", () => { $("olFormPanel").hidden = true; });

    $("olForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const msg = $("olMsg");
      const btn = $("olSubmitBtn");
      msg.textContent = "جارٍ الحفظ...";
      msg.className = "od-inline-msg";
      btn.classList.add("is-loading");
      btn.disabled = true;
      const res = await call("management_add_lecture", {
        p_course_id: Number(f.elements.course_id.value),
        p_title: f.elements.title.value,
        p_description: f.elements.description.value,
        p_lecture_type: f.elements.lecture_type.value,
        p_duration_min: Number(f.elements.duration_min.value) || 120,
        p_youtube_url: f.elements.youtube_url.value || null,
        p_live_url: f.elements.live_url.value || null,
         p_broadcast_mode: f.elements.broadcast_mode.value || null,
         p_broadcast_media: f.elements.broadcast_media.value || null,
        p_scheduled_at: f.elements.scheduled_at.value ? new Date(f.elements.scheduled_at.value).toISOString() : null,
      });
      btn.classList.remove("is-loading");
      btn.disabled = false;
      if (res?.ok) {
        msg.textContent = "تمت الإضافة.";
        msg.className = "od-inline-msg is-success";
        $("olFormPanel").hidden = true;
        f.reset();
        await reload();
      } else {
        msg.textContent = res?.error || "فشل.";
        msg.className = "od-inline-msg is-error";
      }
    });
  },
});