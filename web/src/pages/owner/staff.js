import { boot } from "../../lib/portal.js";
import { supabase } from "../../lib/supabase.js";
import { esc, fmtDate, fmtNum } from "../../lib/fmt.js";
import { icon } from "../../lib/icons.js";

const $ = (id) => document.getElementById(id);

let staff = [];
let courseMap = new Map();
let roleFilter = "all";

const ROLE = {
  teacher: { label: "أستاذ", badge: "ou-badge--teacher" },
  assistant: { label: "مساعد", badge: "ou-badge--assistant" },
};

function emptyState(title, text, ico = "users") {
  return `<div class="od-empty" role="status">
    <span class="od-empty-icon">${icon(ico)}</span>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>
  </div>`;
}

function summaryCard(label, value, ico, tone) {
  return `<div class="os-stat os-stat--${tone}">
    <span class="os-stat-icon">${icon(ico)}</span>
    <span class="os-stat-body">
      <span class="os-stat-value">${fmtNum(value)}</span>
      <span class="os-stat-label">${esc(label)}</span>
    </span>
  </div>`;
}

function renderSummary() {
  const teachers = staff.filter((item) => item.role === "teacher").length;
  const assistants = staff.filter((item) => item.role === "assistant").length;
  const active = staff.filter((item) => item.is_active).length;

  $("osSummary").innerHTML = [
    summaryCard("إجمالي الفريق", staff.length, "users", "navy"),
    summaryCard("الأساتذة", teachers, "users", "gold"),
    summaryCard("المساعدون", assistants, "shield", "green"),
    summaryCard("الحسابات النشطة", active, "checks", "green"),
  ].join("");

  $("osIntro").textContent = staff.length
    ? `${fmtNum(staff.length)} عضواً في الفريق: ${fmtNum(teachers)} أستاذاً و${fmtNum(assistants)} مساعداً.`
    : "الأساتذة والمساعدون الإداريون في المنصة.";
}

function tableHtml(list) {
  const rows = list.map((item) => {
    const role = ROLE[item.role] || { label: item.role || "—", badge: "" };
    const active = !!item.is_active;
    const courses = courseMap.get(item.id) || [];
    const activeCourses = courses.filter((course) => !course.archived).length;

    return `<tr>
      <td data-label="الموظف">
        <div class="os-person">
          <strong>${esc(item.name || "—")}</strong>
          <span class="os-person-id" dir="ltr">${esc(item.platform_id || "—")}</span>
        </div>
      </td>
      <td data-label="البريد" dir="ltr" class="os-ltr">${esc(item.email || "—")}</td>
      <td data-label="الدور"><span class="ou-badge ${role.badge}">${esc(role.label)}</span></td>
      <td data-label="الحالة"><span class="ou-badge ${active ? "ou-badge--ok" : "ou-badge--off"}">${active ? "نشط" : "معطل"}</span></td>
      <td data-label="المقررات">
        <span class="os-course-count">${fmtNum(courses.length)}</span>
        <span class="os-muted">(${fmtNum(activeCourses)} نشط)</span>
      </td>
      <td data-label="تاريخ الإنشاء" class="os-date">${item.created_at ? fmtDate(item.created_at) : "—"}</td>
    </tr>`;
  }).join("");

  return `<div class="od-table-wrap os-table-wrap">
    <table class="od-table os-table">
      <thead><tr><th>الموظف</th><th>البريد</th><th>الدور</th><th>الحالة</th><th>المقررات</th><th>تاريخ الإنشاء</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function applyFilters() {
  const query = $("osSearch").value.trim().toLowerCase();
  const activeOnly = $("osActiveOnly").checked;

  document.querySelectorAll(".os-role-tab").forEach((button) => {
    const active = button.dataset.role === roleFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const filtered = staff.filter((item) => {
    if (roleFilter !== "all" && item.role !== roleFilter) return false;
    if (activeOnly && !item.is_active) return false;
    if (query) {
      const haystack = `${item.name || ""} ${item.email || ""} ${item.platform_id || ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  $("osTable").innerHTML = filtered.length
    ? tableHtml(filtered)
    : emptyState("لا توجد نتائج", "جرّب تغيير البحث أو التصفية.", "users");
  $("osCount").textContent = `${fmtNum(filtered.length)} / ${fmtNum(staff.length)}`;
}

function showError(message) {
  $("osSummary").innerHTML = "";
  $("osTable").innerHTML = emptyState("تعذّر تحميل الموظفين", message || "خطأ غير معروف", "users");
  $("osCount").textContent = "—";
}

async function loadStaff() {
  $("osSummary").innerHTML = Array.from({ length: 4 }, () => '<div class="od-skeleton os-skeleton-stat" aria-hidden="true"></div>').join("");
  $("osTable").innerHTML = `<div class="od-skeleton od-skeleton-row" aria-hidden="true"></div>`.repeat(5);
  $("osCount").textContent = "—";

  try {
    const [usersResult, coursesResult] = await Promise.all([
      supabase
        .from("users")
        .select("id, name, email, role, is_active, platform_id, created_at")
        .in("role", ["teacher", "assistant"])
        .order("name"),
      supabase.from("courses").select("id, teacher_id, archived"),
    ]);

    if (usersResult.error) throw usersResult.error;

    staff = Array.isArray(usersResult.data) ? usersResult.data : [];
    staff.sort((a, b) => {
      if (a.role !== b.role) return a.role === "teacher" ? -1 : 1;
      return String(a.name || "").localeCompare(String(b.name || ""), "ar");
    });

    courseMap = new Map();
    for (const course of (coursesResult.data || [])) {
      if (!courseMap.has(course.teacher_id)) courseMap.set(course.teacher_id, []);
      courseMap.get(course.teacher_id).push(course);
    }

    renderSummary();
    applyFilters();
  } catch (error) {
    showError(error?.message || String(error));
  }
}

function bind() {
  $("osSearch").addEventListener("input", applyFilters);
  $("osActiveOnly").addEventListener("change", applyFilters);

  $("osRoleTabs").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-role]");
    if (!button) return;
    roleFilter = button.dataset.role;
    applyFilters();
  });

  $("osRefresh").addEventListener("click", async () => {
    const button = $("osRefresh");
    if (button.disabled) return;
    button.disabled = true;
    button.classList.add("is-loading");
    try {
      await loadStaff();
    } finally {
      button.disabled = false;
      button.classList.remove("is-loading");
    }
  });
}

boot({
  portal: "owner",
  title: "الموظفون",
  render: async () => {
    bind();
    await loadStaff();
  },
});
