"use client";

import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import {
  bulkEnrollStudents,
  courseMatchesStudent,
  enrollStudentByIdentifier,
  fetchCourseEnrollmentStatuses,
  fetchEnrollmentWorkspace,
  type BulkEnrollResult,
  type CourseEnrollmentStatus,
  type EnrollmentCourse,
  type EnrollmentWorkspaceData,
} from "@/lib/owner/enrollments";

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

function trackLabel(value: string | null | undefined) {
  return value ? (TRACK_LABELS[value] ?? value) : "—";
}

function levelLabel(value: number | null | undefined) {
  return value ? `المستوى ${LEVEL_LABELS[value] ?? value}` : "بلا مستوى";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` || "؟";
}

function courseLabel(course: EnrollmentCourse) {
  return `${course.code} — ${course.title} · ${trackLabel(course.track)} · ${levelLabel(course.level)}`;
}

function noticeText(result: BulkEnrollResult) {
  const parts = [
    `أُضيف ${formatCount(result.inserted)}`,
    result.reactivated > 0 ? `وفُعّل ${formatCount(result.reactivated)}` : null,
    result.skipped > 0 ? `وتُخطّي ${formatCount(result.skipped)}` : null,
  ].filter(Boolean);
  return `${parts.join("، ")}.`;
}

export function EnrollmentWorkspace() {
  const [data, setData] = useState<EnrollmentWorkspaceData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<number>>(
    new Set(),
  );
  const [trackFilter, setTrackFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [enforceScope, setEnforceScope] = useState(true);
  const [includeFamily, setIncludeFamily] = useState(true);
  const [reactivate, setReactivate] = useState(true);
  const [notify, setNotify] = useState(true);
  const [archive, setArchive] = useState(true);
  const [statuses, setStatuses] = useState<CourseEnrollmentStatus[]>([]);
  const [busyAction, setBusyAction] = useState<
    "selected" | "matching" | "code" | null
  >(null);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const applyWorkspace = useCallback((result: EnrollmentWorkspaceData) => {
    setData(result);
    setStatus("ready");

    const params = new URLSearchParams(window.location.search);
    const requested = Number(params.get("course"));
    const active = result.courses.filter((course) => !course.archived);
    const initial =
      active.find((course) => course.id === requested) ?? active[0] ?? null;
    setSelectedCourseIds((current) =>
      current.length > 0
        ? current.filter((id) => active.some((course) => course.id === id))
        : initial
          ? [initial.id]
          : [],
    );
  }, []);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await fetchEnrollmentWorkspace();
      applyWorkspace(result);
    } catch {
      setStatus("error");
    }
  }, [applyWorkspace]);

  useEffect(() => {
    let active = true;

    async function initial() {
      try {
        const result = await fetchEnrollmentWorkspace();
        if (!active) return;
        applyWorkspace(result);
      } catch {
        if (active) setStatus("error");
      }
    }

    void initial();

    return () => {
      active = false;
    };
  }, [applyWorkspace]);

  useEffect(() => {
    let active = true;

    async function loadStatuses() {
      const rows =
        selectedCourseIds.length > 0
          ? await fetchCourseEnrollmentStatuses(selectedCourseIds).catch(
              () => [] as CourseEnrollmentStatus[],
            )
          : [];
      if (active) setStatuses(rows);
    }

    void loadStatuses();

    return () => {
      active = false;
    };
  }, [selectedCourseIds]);

  const activeCourses = useMemo(
    () => (data?.courses ?? []).filter((course) => !course.archived),
    [data],
  );
  const primaryCourse = useMemo(
    () =>
      activeCourses.find((course) => course.id === selectedCourseIds[0]) ??
      null,
    [activeCourses, selectedCourseIds],
  );

  const enrolledStudentIds = useMemo(() => {
    const map = new Map<number, "active" | "suspended">();
    for (const row of statuses) {
      if (row.status === "active") map.set(row.student_id, "active");
      else if (!map.has(row.student_id)) map.set(row.student_id, "suspended");
    }
    return map;
  }, [statuses]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.students ?? []).filter((student) => {
      if (trackFilter !== "all" && student.track !== trackFilter) return false;
      if (levelFilter !== "all" && String(student.level ?? "") !== levelFilter)
        return false;
      if (
        term &&
        ![student.name, student.platform_id, student.university_id]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      ) {
        return false;
      }
      if (
        enforceScope &&
        selectedCourseIds.length > 0 &&
        !activeCourses.some(
          (course) =>
            selectedCourseIds.includes(course.id) &&
            courseMatchesStudent(course, student),
        )
      ) {
        return false;
      }
      return true;
    });
  }, [
    data,
    trackFilter,
    levelFilter,
    search,
    enforceScope,
    selectedCourseIds,
    activeCourses,
  ]);

  const visibleSelectedCount = filteredStudents.filter((student) =>
    selectedStudentIds.has(student.id),
  ).length;

  const selectedCourses = activeCourses.filter((course) =>
    selectedCourseIds.includes(course.id),
  );

  function toggleCourse(courseId: number) {
    setSelectedCourseIds((current) =>
      current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId],
    );
    setSelectedStudentIds(new Set());
  }

  function toggleStudent(studentId: number) {
    setSelectedStudentIds((current) => {
      const next = new Set(current);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  }

  function selectVisible() {
    setSelectedStudentIds(
      new Set(filteredStudents.map((student) => student.id)),
    );
  }

  function clearSelection() {
    setSelectedStudentIds(new Set());
  }

  async function runBulk(mode: "selected" | "matching") {
    if (busyAction || selectedCourseIds.length === 0) return;
    if (mode === "selected" && selectedStudentIds.size === 0) {
      setNotice({ kind: "error", text: "اختر طالبًا واحدًا على الأقل." });
      return;
    }

    setBusyAction(mode);
    setNotice(null);
    try {
      const outcome = await bulkEnrollStudents({
        courseIds: selectedCourseIds,
        studentIds: mode === "selected" ? [...selectedStudentIds] : undefined,
        allMatching: mode === "matching",
        trackFilter: trackFilter === "all" ? undefined : trackFilter,
        levelFilter: levelFilter === "all" ? null : Number(levelFilter),
        search: search.trim() || undefined,
        enforceScope,
        includeFamily,
        reactivate,
        notify,
        archive,
      });

      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }

      setNotice({
        kind: "success",
        text:
          mode === "matching"
            ? `تم تسجيل كل الطلاب المطابقين. ${noticeText(outcome.result)}`
            : `تم تنفيذ التسجيل. ${noticeText(outcome.result)}`,
      });
      setSelectedStudentIds(new Set());
      const refreshed = await fetchCourseEnrollmentStatuses(selectedCourseIds)
        .then((rows) => rows)
        .catch(() => [] as CourseEnrollmentStatus[]);
      setStatuses(refreshed);
    } finally {
      setBusyAction(null);
    }
  }

  async function enrollByCode() {
    if (busyAction || !primaryCourse || !code.trim()) return;
    setBusyAction("code");
    setNotice(null);
    try {
      const outcome = await enrollStudentByIdentifier({
        courseId: primaryCourse.id,
        identifier: code.trim(),
        enforceScope,
        includeFamily,
        notify,
      });
      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }
      setCode("");
      setNotice({
        kind: "success",
        text: `تم تسجيل ${outcome.name || "الطالب"} في ${primaryCourse.code}.`,
      });
      const refreshed = await fetchCourseEnrollmentStatuses(selectedCourseIds)
        .then((rows) => rows)
        .catch(() => [] as CourseEnrollmentStatus[]);
      setStatuses(refreshed);
    } finally {
      setBusyAction(null);
    }
  }

  if (status === "loading") {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (status === "error" || !data) {
    return (
      <EmptyState
        icon={WifiOff}
        title="تعذّر تحميل مساحة التسجيل"
        description="تحقّق من الاتصال ثم أعد المحاولة."
        action={
          <Button variant="outline" onClick={() => void load()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">تسجيل الطلاب</h2>
          <p className="mt-1 text-xs text-az-muted">
            اختر المقررات والطلاب، وطبّق الفلاتر والخيارات حسب الحاجة. كل خيار
            مستقل ويمكن تعطيله.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/owner/users"
            className={buttonClass({ variant: "outline", size: "md" })}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            إنشاء مستخدم
          </Link>
          <Button
            variant="outline"
            onClick={() => void load()}
            disabled={busyAction !== null}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            تحديث
          </Button>
        </div>
      </div>

      {notice ? (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "rounded-az-sm border px-3 py-2 text-xs leading-6",
            notice.kind === "error"
              ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
              : "border-az-ok/20 bg-az-ok-bg text-az-ok",
          )}
        >
          {notice.text}
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <SummaryTile
          label="المقررات المحددة"
          value={selectedCourses.length}
          hint={primaryCourse ? primaryCourse.code : "اختر مقررًا"}
        />
        <SummaryTile
          label="الطلاب المطابقون"
          value={filteredStudents.length}
          hint={enforceScope ? "داخل نطاق المقرر" : "كل الطلاب"}
        />
        <SummaryTile
          label="المحددون للتسجيل"
          value={selectedStudentIds.size}
          hint="قابل للتعديل قبل التنفيذ"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>المقررات المستهدفة</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  يمكن اختيار أكثر من مقرر. تُطبَّق قيود كل مقرر على حدة.
                </p>
              </div>
              <Pill tone="neutral" size="sm">
                {formatCount(selectedCourses.length)}
              </Pill>
            </CardHeader>
            <CardContent>
              <div className="grid max-h-56 gap-2 overflow-y-auto pe-1 sm:grid-cols-2">
                {activeCourses.map((course) => {
                  const checked = selectedCourseIds.includes(course.id);
                  return (
                    <label
                      key={course.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-az-sm border px-3 py-2 text-xs",
                        checked
                          ? "border-az-gold/50 bg-az-gold/5"
                          : "border-az-line bg-az-subtle",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourse(course.id)}
                        className="mt-0.5 h-3.5 w-3.5 accent-az-gold"
                      />
                      <span className="min-w-0">
                        <span className="block font-bold text-az-ink">
                          {course.code} — {course.title}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-az-muted">
                          {trackLabel(course.track)} · {levelLabel(course.level)}
                          {course.teacher_name
                            ? ` · ${course.teacher_name}`
                            : ""}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>الطلاب</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  {primaryCourse
                    ? `النطاق المرجعي: ${courseLabel(primaryCourse)}`
                    : "اختر مقررًا لعرض الطلاب المتوافقين."}
                </p>
              </div>
              <Pill tone="neutral" size="sm">
                {formatCount(filteredStudents.length)}
              </Pill>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr]">
                <Field id="enrollment-search" label="بحث">
                  <SearchInput
                    id="enrollment-search"
                    label="بحث عن طالب"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="الاسم أو رمز المنصة أو الرقم الجامعي"
                  />
                </Field>
                <Field id="enrollment-track-filter" label="المسار">
                  <Select
                    id="enrollment-track-filter"
                    aria-label="فلتر المسار"
                    value={trackFilter}
                    onChange={(event) => setTrackFilter(event.target.value)}
                  >
                    <option value="all">كل المسارات</option>
                    {Object.entries(TRACK_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field id="enrollment-level-filter" label="المستوى">
                  <Select
                    id="enrollment-level-filter"
                    aria-label="فلتر المستوى"
                    value={levelFilter}
                    onChange={(event) => setLevelFilter(event.target.value)}
                  >
                    <option value="all">كل المستويات</option>
                    {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        المستوى {label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={selectVisible}>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  تحديد الظاهر ({formatCount(filteredStudents.length)})
                </Button>
                <Button variant="ghost" size="sm" onClick={clearSelection}>
                  مسح التحديد
                </Button>
                <Pill tone="info" size="sm">
                  المحدد: {formatCount(selectedStudentIds.size)}
                </Pill>
                {visibleSelectedCount !== selectedStudentIds.size ? (
                  <span className="text-[10px] text-az-muted">
                    بعض المحددين خارج الفلتر الحالي
                  </span>
                ) : null}
              </div>

              {filteredStudents.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={Users}
                    title="لا يوجد طلاب مطابقون"
                    description="غيّر الفلاتر أو فعّل «تجاوز قيود المستوى والمسار»."
                  />
                </div>
              ) : (
                <ul className="mt-3 max-h-[28rem] divide-y divide-az-line overflow-y-auto rounded-az-sm border border-az-line">
                  {filteredStudents.map((student) => {
                    const isSelected = selectedStudentIds.has(student.id);
                    const enrolled = enrolledStudentIds.get(student.id);
                    return (
                      <li
                        key={student.id}
                        className={cn(
                          "flex flex-wrap items-center gap-2.5 px-3 py-2",
                          isSelected && "bg-az-gold/[0.05]",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleStudent(student.id)}
                          aria-label={`تحديد ${student.name}`}
                          className="h-3.5 w-3.5 accent-az-gold"
                        />
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-navy/5 text-[10px] font-bold text-az-navy">
                          {initials(student.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-az-ink">
                            {student.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                            <span dir="ltr">{student.platform_id ?? "—"}</span>
                            <span>{trackLabel(student.track)}</span>
                            <span>{levelLabel(student.level)}</span>
                            {student.university_id ? (
                              <span dir="ltr">{student.university_id}</span>
                            ) : null}
                          </div>
                        </div>
                        {enrolled ? (
                          <Pill
                            tone={enrolled === "active" ? "success" : "neutral"}
                            size="sm"
                            dot
                          >
                            {enrolled === "active" ? "مسجل" : "موقوف"}
                          </Pill>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>خيارات التسجيل</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <OptionRow
                label="تطبيق قيود المستوى والمسار"
                hint="عطّله للاستثناء الإداري."
                checked={enforceScope}
                onChange={setEnforceScope}
              />
              <OptionRow
                label="تسجيل الأصل والفرع المناسب"
                hint="يضيف فرع الجنس تلقائيًا عند الأصل."
                checked={includeFamily}
                onChange={setIncludeFamily}
              />
              <OptionRow
                label="إعادة تفعيل التسجيل الموقوف"
                checked={reactivate}
                onChange={setReactivate}
              />
              <OptionRow
                label="إرسال إشعار للطالب"
                checked={notify}
                onChange={setNotify}
              />
              <OptionRow
                label="أرشفة عملية التسجيل"
                checked={archive}
                onChange={setArchive}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>تنفيذ التسجيل</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                fullWidth
                onClick={() => void runBulk("selected")}
                disabled={
                  busyAction !== null ||
                  selectedCourseIds.length === 0 ||
                  selectedStudentIds.size === 0
                }
                aria-busy={busyAction === "selected"}
              >
                {busyAction === "selected" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                تسجيل المحدد ({formatCount(selectedStudentIds.size)})
              </Button>
              <Button
                fullWidth
                variant="outline"
                onClick={() => void runBulk("matching")}
                disabled={
                  busyAction !== null || selectedCourseIds.length === 0
                }
                aria-busy={busyAction === "matching"}
              >
                {busyAction === "matching" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Users className="h-4 w-4" aria-hidden="true" />
                )}
                تسجيل كل المطابقين
              </Button>
              <p className="text-[10px] leading-5 text-az-muted">
                «كل المطابقين» يعتمد على الفلاتر الحالية ونطاق المقرر، ويتخطى
                المسجلين تلقائيًا.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>تسجيل بالرمز</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Field
                id="enrollment-code"
                label="رمز المنصة أو الرقم الجامعي"
                hint={
                  primaryCourse
                    ? `سيُسجَّل في ${primaryCourse.code}.`
                    : "اختر مقررًا أولًا."
                }
              >
                <input
                  id="enrollment-code"
                  dir="ltr"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="BM0001"
                  className="min-h-10 w-full rounded-az-sm border border-az-line bg-az-surface px-3 text-sm text-az-ink outline-none focus:border-az-gold"
                  disabled={busyAction !== null}
                />
              </Field>
              <Button
                fullWidth
                variant="outline"
                onClick={() => void enrollByCode()}
                disabled={
                  busyAction !== null || !primaryCourse || !code.trim()
                }
                aria-busy={busyAction === "code"}
              >
                {busyAction === "code" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                تسجيل الطالب
              </Button>
            </CardContent>
          </Card>

          <div className="rounded-az-md border border-dashed border-az-line bg-az-subtle p-3 text-[10px] leading-5 text-az-muted">
            <BookOpen className="me-1 inline h-3.5 w-3.5" aria-hidden="true" />
            المقررات الأصلية تُسجّل معها فروع الجنس عند تفعيل الخيار. يمكن
            تعطيل كل خيار حسب الحوجة.
          </div>
        </aside>
      </div>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <div className="rounded-az-md border border-az-line bg-az-surface px-3 py-2 shadow-az-sm">
      <p className="text-[10px] font-semibold text-az-muted">{label}</p>
      <p className="mt-0.5 text-lg font-bold text-az-ink">
        {formatCount(value)}
      </p>
      <p className="mt-0.5 text-[10px] text-az-muted">{hint}</p>
    </div>
  );
}

function OptionRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2 text-xs text-az-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-3.5 w-3.5 accent-az-gold"
      />
      <span>
        <span className="block font-semibold">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-[10px] leading-4 text-az-muted">
            {hint}
          </span>
        ) : null}
      </span>
    </label>
  );
}
