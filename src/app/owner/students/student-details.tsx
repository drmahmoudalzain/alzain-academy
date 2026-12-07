"use client";

import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MoveRight,
  Plus,
  RefreshCw,
  Route,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DeleteUserDialog } from "@/components/owner/delete-user-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import {
  generateTemporaryPassword,
  invokeOwnerAdmin,
  ownerAdminResponseError,
} from "@/lib/owner/admin";
import { formatCount } from "@/lib/owner/format";
import {
  fetchStudentEnrollments,
  type OwnerStudent,
  type OwnerStudentCourse,
  type StudentEnrollment,
} from "@/lib/owner/students";
import {
  removeEnrollment,
  setEnrollmentStatus,
} from "@/lib/owner/enrollments";
import { getSupabaseClient } from "@/lib/supabase";

function courseMatchesStudent(
  course: OwnerStudentCourse,
  track: string | null,
  level: number | null,
): boolean {
  if (course.level !== null) {
    if (level === null || Number(course.level) !== Number(level)) {
      return false;
    }
  }
  const courseTrack = course.track ?? "";
  if (!courseTrack) return true;
  if (courseTrack === "bachelor") {
    return track === "bachelor_m" || track === "bachelor_f";
  }
  return track === courseTrack;
}

const TRACK_OPTIONS = [
  { value: "bachelor_m", label: "بكالوريوس · ذكور" },
  { value: "bachelor_f", label: "بكالوريوس · إناث" },
  { value: "equiv", label: "معادل" },
  { value: "external", label: "خارجي" },
  { value: "grad", label: "دراسات عليا" },
];

const LEVEL_OPTIONS = [
  { value: "1", label: "الأول" },
  { value: "2", label: "الثاني" },
  { value: "3", label: "الثالث" },
  { value: "4", label: "الرابع" },
];

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

type ActionKey = "enroll" | "transfer" | "track" | "password" | "status" | "remove";

type Message = { kind: "success" | "error"; text: string };

type StudentDetailsModalProps = {
  student: OwnerStudent;
  courses: OwnerStudentCourse[];
  onClose: () => void;
  onChanged: (message: string) => void;
};

function Detail({
  label,
  value,
  ltr = false,
}: {
  label: string;
  value: string | null | undefined;
  ltr?: boolean;
}) {
  return (
    <div>
      <dt className="text-[11px] text-az-muted">{label}</dt>
      <dd
        className="mt-0.5 text-sm font-semibold text-az-ink"
        dir={ltr ? "ltr" : undefined}
      >
        {value || "—"}
      </dd>
    </div>
  );
}

export function StudentDetailsModal({
  student,
  courses,
  onClose,
  onChanged,
}: StudentDetailsModalProps) {
  const [profile, setProfile] = useState(student);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[] | null>(
    null,
  );
  const [enrollmentsError, setEnrollmentsError] = useState(false);
  const [busyAction, setBusyAction] = useState<ActionKey | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const [enrollCourseId, setEnrollCourseId] = useState("");
  const [enrollEnforceScope, setEnrollEnforceScope] = useState(true);
  const [enrollIncludeFamily, setEnrollIncludeFamily] = useState(true);
  const [fromCourseId, setFromCourseId] = useState("");
  const [toCourseId, setToCourseId] = useState("");
  const [newTrack, setNewTrack] = useState(
    profile.track && TRACK_OPTIONS.some((option) => option.value === profile.track)
      ? profile.track
      : "bachelor_m",
  );
  const [newLevel, setNewLevel] = useState(
    profile.level ? String(profile.level) : "",
  );
  const [password, setPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const busy = busyAction !== null;

  useEffect(() => {
    let active = true;

    void fetchStudentEnrollments(student.id)
      .then((data) => {
        if (!active) return;
        setEnrollments(data);
        setEnrollmentsError(false);
      })
      .catch(() => {
        if (!active) return;
        setEnrollments([]);
        setEnrollmentsError(true);
      });

    return () => {
      active = false;
    };
  }, [student.id]);

  const activeCourses = useMemo(
    () => courses.filter((course) => !course.archived),
    [courses],
  );

  const activeEnrollments = useMemo(
    () =>
      (enrollments ?? []).filter(
        (enrollment) => enrollment.status === "active",
      ),
    [enrollments],
  );

  const enrollableCourses = useMemo(
    () =>
      activeCourses.filter(
        (course) =>
          !activeEnrollments.some(
            (enrollment) => enrollment.course_id === course.id,
          ) &&
          (!enrollEnforceScope ||
            courseMatchesStudent(course, profile.track, profile.level)),
      ),
    [activeCourses, activeEnrollments, enrollEnforceScope, profile],
  );

  const transferTargets = useMemo(
    () =>
      activeCourses.filter(
        (course) => String(course.id) !== fromCourseId,
      ),
    [activeCourses, fromCourseId],
  );

  async function reloadEnrollments() {
    setEnrollments(null);
    try {
      const data = await fetchStudentEnrollments(student.id);
      setEnrollments(data);
      setEnrollmentsError(false);
    } catch {
      setEnrollments([]);
      setEnrollmentsError(true);
    }
  }

  function fail(text: string) {
    setMessage({ kind: "error", text });
  }

  async function enrollStudent() {
    if (!enrollCourseId || busy) return;
    setBusyAction("enroll");
    setMessage(null);

    try {
      const identifier =
        profile.platform_id ||
        profile.university_id ||
        profile.email ||
        String(profile.id);

      const { data, error } = await getSupabaseClient().rpc(
        "management_enroll_student",
        {
          p_course_id: Number(enrollCourseId),
          p_identifier: identifier,
          p_enforce_scope: enrollEnforceScope,
          p_include_family: enrollIncludeFamily,
        },
      );

      if (error) {
        fail("تعذّر تسجيل الطالب. حاول مرة أخرى.");
        return;
      }

      const result = data as { ok?: boolean; error?: string } | null;
      if (result?.ok !== true) {
        fail(String(result?.error || "تعذّر تسجيل الطالب."));
        return;
      }

      setEnrollCourseId("");
      setMessage({ kind: "success", text: "تم تسجيل الطالب في المقرر." });
      await reloadEnrollments();
      onChanged("تم تحديث تسجيلات الطالب.");
    } finally {
      setBusyAction(null);
    }
  }

  async function transferStudent() {
    if (!fromCourseId || !toCourseId || busy) return;
    setBusyAction("transfer");
    setMessage(null);

    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_transfer_student",
        {
          p_student_id: profile.id,
          p_from_course_id: Number(fromCourseId),
          p_to_course_id: Number(toCourseId),
        },
      );

      if (error) {
        fail("تعذّر نقل الطالب. حاول مرة أخرى.");
        return;
      }

      const result = data as { ok?: boolean; error?: string } | null;
      if (result?.ok !== true) {
        fail(String(result?.error || "تعذّر نقل الطالب."));
        return;
      }

      setFromCourseId("");
      setToCourseId("");
      setMessage({
        kind: "success",
        text: "تم النقل مع حفظ الدرجات والحضور.",
      });
      await reloadEnrollments();
      onChanged("تم تحديث تسجيلات الطالب.");
    } finally {
      setBusyAction(null);
    }
  }

  async function toggleEnrollmentStatus(enrollment: StudentEnrollment) {
    if (busy) return;
    setBusyAction("status");
    setMessage(null);
    try {
      const outcome = await setEnrollmentStatus({
        courseId: enrollment.course_id,
        studentId: profile.id,
        status: enrollment.status === "active" ? "suspended" : "active",
      });
      if (!outcome.ok) {
        fail(outcome.error);
        return;
      }
      setMessage({
        kind: "success",
        text:
          enrollment.status === "active"
            ? "تم إيقاف التسجيل."
            : "تم تفعيل التسجيل.",
      });
      await reloadEnrollments();
      onChanged("تم تحديث حالة التسجيل.");
    } finally {
      setBusyAction(null);
    }
  }

  async function removeStudentEnrollment(enrollment: StudentEnrollment) {
    if (busy) return;
    setBusyAction("remove");
    setMessage(null);
    try {
      const outcome = await removeEnrollment({
        courseId: enrollment.course_id,
        studentId: profile.id,
      });
      if (!outcome.ok) {
        fail(outcome.error);
        return;
      }
      setMessage({
        kind: "success",
        text: outcome.suspendedInsteadOfDelete
          ? "للتسجيل تاريخ محفوظ، فأُوقف بدل الحذف."
          : "تمت إزالة التسجيل.",
      });
      await reloadEnrollments();
      onChanged("تم تحديث تسجيلات الطالب.");
    } finally {
      setBusyAction(null);
    }
  }

  async function changeTrack() {
    if (busy) return;
    setBusyAction("track");
    setMessage(null);

    try {
      const level = newLevel ? Number(newLevel) : null;
      const { data, error } = await getSupabaseClient().rpc(
        "management_change_student_track",
        {
          p_student_id: profile.id,
          p_track: newTrack,
          p_level: level ?? undefined,
          p_sync_enrollments: true,
        },
      );

      if (error) {
        fail("تعذّر تغيير المسار. حاول مرة أخرى.");
        return;
      }

      const result = data as { ok?: boolean; error?: string } | null;
      if (result?.ok !== true) {
        fail(String(result?.error || "تعذّر تغيير المسار."));
        return;
      }

      setProfile((current) => ({ ...current, track: newTrack, level }));
      setMessage({
        kind: "success",
        text: "تم تغيير المسار ومزامنة التسجيلات.",
      });
      await reloadEnrollments();
      onChanged("تم تحديث مسار الطالب.");
    } finally {
      setBusyAction(null);
    }
  }

  async function resetPassword() {
    if (busy) return;
    setBusyAction("password");
    setMessage(null);
    setPassword(null);
    setCopied(false);

    try {
      const generated = generateTemporaryPassword();
      const result = await invokeOwnerAdmin({
        op: "reset_password",
        user_id: profile.id,
        password: generated,
      });

      if (result.ok !== true) {
        fail(ownerAdminResponseError(result));
        return;
      }

      setPassword(generated);
      setMessage({
        kind: "success",
        text: "تم تعيين كلمة مرور مؤقتة. انسخها الآن.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function copyPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      fail("تعذّر النسخ تلقائيًا. حدّد كلمة المرور وانسخها يدويًا.");
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={`بيانات ${profile.name}`}
      description="ملف الطالب وتسجيلاته وإجراءاته."
      size="lg"
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <Button variant="outline" onClick={onClose} disabled={busy}>
          إغلاق
        </Button>
      }
    >
      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={
            message.kind === "error"
              ? "mb-4 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
              : "mb-4 rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs leading-5 text-az-ok"
          }
        >
          {message.text}
        </p>
      ) : null}

      <section aria-label="بيانات الطالب">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label="الاسم" value={profile.name} />
          <Detail label="رمز المنصة" value={profile.platform_id} ltr />
          <Detail label="البريد" value={profile.email} ltr />
          <Detail label="الهاتف" value={profile.phone} ltr />
          <Detail label="الرقم الجامعي" value={profile.university_id} ltr />
          <Detail
            label="المسار"
            value={profile.track ? TRACK_LABELS[profile.track] ?? profile.track : null}
          />
          <Detail
            label="المستوى"
            value={profile.level ? String(profile.level) : null}
          />
          <Detail
            label="النوع"
            value={
              profile.gender === "M"
                ? "ذكر"
                : profile.gender === "F"
                  ? "أنثى"
                  : null
            }
          />
          <Detail label="الحالة" value={profile.is_active ? "نشط" : "موقوف"} />
          <Detail label="الحالة الأكاديمية" value={profile.academic_status} />
        </dl>
      </section>

      <section className="mt-5" aria-label="تسجيلات الطالب">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-az-ink">التسجيلات</h3>
          {enrollments ? (
            <Pill tone="neutral" size="sm">
              {formatCount(enrollments.length)}
            </Pill>
          ) : null}
        </div>

        {enrollments === null ? (
          <div className="mt-2 space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : enrollmentsError ? (
          <EmptyState
            icon={RefreshCw}
            title="تعذّر تحميل التسجيلات"
            description="أعد المحاولة لقراءة مقررات الطالب."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => void reloadEnrollments()}
              >
                إعادة المحاولة
              </Button>
            }
          />
        ) : enrollments.length === 0 ? (
          <p className="mt-2 rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-4 text-center text-xs text-az-muted">
            لا توجد تسجيلات لهذا الطالب.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-az-line rounded-az-sm border border-az-line">
            {enrollments.map((enrollment, index) => (
              <li
                key={`${enrollment.course_id}-${index}`}
                className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-az-ink">
                    {enrollment.course_title || `مقرر #${enrollment.course_id}`}
                  </span>
                  <span
                    lang="en"
                    dir="ltr"
                    className="block text-[11px] text-az-muted"
                  >
                    {enrollment.course_code || "—"}
                  </span>
                </span>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Pill
                    tone={enrollment.status === "active" ? "success" : "neutral"}
                    size="sm"
                    dot
                  >
                    {enrollment.status === "active" ? "نشط" : "موقوف"}
                  </Pill>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void toggleEnrollmentStatus(enrollment)}
                  >
                    {enrollment.status === "active" ? "إيقاف" : "تفعيل"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    className="text-az-danger"
                    onClick={() => void removeStudentEnrollment(enrollment)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    إزالة
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-2" aria-label="الإجراءات">
        <div className="rounded-az-md border border-az-line p-3">
          <h3 className="text-xs font-bold text-az-ink">تسجيل في مقرر</h3>
          <div className="mt-2">
            <Field id="student-enroll-course" label="المقرر">
              <Select
                id="student-enroll-course"
                value={enrollCourseId}
                onChange={(event) => setEnrollCourseId(event.target.value)}
                disabled={busy}
              >
                <option value="">— اختر المقرر —</option>
                {enrollableCourses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} — {course.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-2 space-y-1.5">
            <label className="flex items-center gap-2 text-[11px] text-az-muted">
              <input
                type="checkbox"
                checked={enrollEnforceScope}
                onChange={(event) =>
                  setEnrollEnforceScope(event.target.checked)
                }
                className="h-3.5 w-3.5 accent-az-gold"
              />
              تطبيق قيود المستوى والمسار
            </label>
            <label className="flex items-center gap-2 text-[11px] text-az-muted">
              <input
                type="checkbox"
                checked={enrollIncludeFamily}
                onChange={(event) =>
                  setEnrollIncludeFamily(event.target.checked)
                }
                className="h-3.5 w-3.5 accent-az-gold"
              />
              تسجيل الأصل والفرع المناسب
            </label>
            {!enrollEnforceScope ? (
              <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-2 py-1.5 text-[10px] leading-5 text-az-warn">
                وضع الاستثناء: يمكن تسجيل الطالب في مقرر خارج مستوىه أو مساره.
              </p>
            ) : null}
          </div>
          <Button
            size="sm"
            className="mt-2 w-full"
            onClick={() => void enrollStudent()}
            disabled={busy || !enrollCourseId}
          >
            {busyAction === "enroll" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            تسجيل
          </Button>
        </div>

        <div className="rounded-az-md border border-az-line p-3">
          <h3 className="text-xs font-bold text-az-ink">تغيير المسار</h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Select
              aria-label="المسار الجديد"
              value={newTrack}
              onChange={(event) => setNewTrack(event.target.value)}
              disabled={busy}
            >
              {TRACK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="المستوى"
              value={newLevel}
              onChange={(event) => setNewLevel(event.target.value)}
              disabled={busy}
            >
              <option value="">— المستوى —</option>
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 w-full"
            onClick={() => void changeTrack()}
            disabled={busy}
          >
            {busyAction === "track" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            تحديث المسار
          </Button>
        </div>

        <div className="rounded-az-md border border-az-line p-3">
          <h3 className="text-xs font-bold text-az-ink">نقل بين مقررين</h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Select
              aria-label="من مقرر"
              value={fromCourseId}
              onChange={(event) => setFromCourseId(event.target.value)}
              disabled={busy || activeEnrollments.length === 0}
            >
              <option value="">— من مقرر —</option>
              {activeEnrollments.map((enrollment, index) => (
                <option key={`${enrollment.course_id}-${index}`} value={enrollment.course_id}>
                  {enrollment.course_code || `#${enrollment.course_id}`}
                </option>
              ))}
            </Select>
            <Select
              aria-label="إلى مقرر"
              value={toCourseId}
              onChange={(event) => setToCourseId(event.target.value)}
              disabled={busy || !fromCourseId}
            >
              <option value="">— إلى مقرر —</option>
              {transferTargets.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code}
                </option>
              ))}
            </Select>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 w-full"
            onClick={() => void transferStudent()}
            disabled={busy || !fromCourseId || !toCourseId}
          >
            {busyAction === "transfer" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <MoveRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            نقل
          </Button>
          {activeEnrollments.length === 0 ? (
            <p className="mt-1.5 text-[10px] text-az-muted">
              لا توجد تسجيلات نشطة للنقل.
            </p>
          ) : null}
        </div>

        <div className="rounded-az-md border border-az-line p-3">
          <h3 className="text-xs font-bold text-az-ink">كلمة المرور</h3>
          <p className="mt-1 text-[11px] leading-5 text-az-muted">
            تعيين كلمة مرور مؤقتة تُعرض مرة واحدة وتُلزم التغيير عند الدخول.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 w-full"
            onClick={() => void resetPassword()}
            disabled={busy}
          >
            {busyAction === "password" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            إعادة تعيين كلمة المرور
          </Button>

          {password ? (
            <div className="mt-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <code
                dir="ltr"
                className="block select-all text-center text-sm font-bold tracking-[0.2em] text-az-ink"
              >
                {password}
              </code>
              <Button
                size="sm"
                variant="ghost"
                className="mt-1 w-full"
                onClick={() => void copyPassword()}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? "تم النسخ" : "نسخ كلمة المرور"}
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      <section
        className="mt-5 rounded-az-md border border-az-danger/20 bg-az-danger-bg/40 p-3"
        aria-label="حذف الطالب"
      >
        <h3 className="text-xs font-bold text-az-danger">حذف الطالب نهائيًا</h3>
        <p className="mt-1 text-[11px] leading-5 text-az-muted">
          يُسمح بالحذف فقط إذا لم يكن للطالب تسجيلات أو درجات أو حضور أو نقاط.
          وإلا استخدم تعطيل الحساب أو الأرشفة الأكاديمية.
        </p>
        <Button
          size="sm"
          variant="danger"
          className="mt-2"
          onClick={() => setDeleteOpen(true)}
          disabled={busy}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          حذف نهائي
        </Button>
      </section>

      {deleteOpen ? (
        <DeleteUserDialog
          user={profile}
          onClose={() => setDeleteOpen(false)}
          onDeleted={(text) => {
            setDeleteOpen(false);
            onChanged(text);
            onClose();
          }}
        />
      ) : null}
    </Modal>
  );
}
