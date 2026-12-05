"use client";

import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DeleteUserDialog } from "@/components/owner/delete-user-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import {
  generateTemporaryPassword,
  invokeOwnerAdmin,
  ownerAdminResponseError,
  setUserActive,
} from "@/lib/owner/admin";
import { formatAbsoluteTime, formatCount, formatDate } from "@/lib/owner/format";
import {
  fetchStaffCourses,
  type OwnerStaffCourse,
  type OwnerStaffMember,
} from "@/lib/owner/staff";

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

function roleLabel(member: OwnerStaffMember): string {
  if (
    member.role === "teacher" &&
    member.platform_id?.trim().toUpperCase().startsWith("AD")
  ) {
    return "مالك";
  }
  return member.role === "teacher"
    ? "أستاذ"
    : member.role === "assistant"
      ? "مساعد إداري"
      : member.role || "—";
}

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

export function StaffDetailsModal({
  member,
  onClose,
  onChanged,
}: {
  member: OwnerStaffMember;
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const [courses, setCourses] = useState<OwnerStaffCourse[] | null>(null);
  const [coursesError, setCoursesError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState(member.is_active);
  const [toggleBusy, setToggleBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;

    void fetchStaffCourses(member.id)
      .then((rows) => {
        if (!active) return;
        setCourses(rows);
        setCoursesError(false);
      })
      .catch(() => {
        if (!active) return;
        setCourses([]);
        setCoursesError(true);
      });

    return () => {
      active = false;
    };
  }, [member.id]);

  async function reloadCourses() {
    setCourses(null);
    try {
      const rows = await fetchStaffCourses(member.id);
      setCourses(rows);
      setCoursesError(false);
    } catch {
      setCourses([]);
      setCoursesError(true);
    }
  }

  async function resetPassword() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setPassword(null);
    setCopied(false);

    try {
      const generated = generateTemporaryPassword();
      const result = await invokeOwnerAdmin({
        op: "reset_password",
        user_id: member.id,
        password: generated,
      });

      if (result.ok !== true) {
        setMessage({
          kind: "error",
          text: ownerAdminResponseError(result),
        });
        return;
      }

      setPassword(generated);
      setMessage({
        kind: "success",
        text: "تم تعيين كلمة مرور مؤقتة. انسخها الآن.",
      });
      onChanged("تم تحديث كلمة مرور الموظف.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive() {
    if (toggleBusy) return;
    setToggleBusy(true);
    setMessage(null);
    try {
      const next = !active;
      const result = await setUserActive(member.id, next);
      if (!result.ok) {
        setMessage({
          kind: "error",
          text: ownerAdminResponseError({ ok: false, code: result.code }),
        });
        return;
      }
      setActive(next);
      setMessage({
        kind: "success",
        text: next ? "تم تفعيل الحساب." : "تم تعطيل الحساب وقطع جلساته.",
      });
      onChanged(next ? "تم تفعيل حساب الموظف." : "تم تعطيل حساب الموظف.");
    } finally {
      setToggleBusy(false);
    }
  }

  async function copyPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setMessage({
        kind: "error",
        text: "تعذّر النسخ تلقائيًا. حدّد كلمة المرور وانسخها يدويًا.",
      });
    }
  }

  const activeCourses = (courses ?? []).filter((course) => !course.archived);
  const archivedCourses = (courses ?? []).filter((course) => course.archived);

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={`بيانات ${member.name}`}
      description="ملف الموظف والمقررات المسندة وإجراءات الحساب."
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

      <section aria-label="بيانات الموظف">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label="الاسم" value={member.name} />
          <Detail label="رمز المنصة" value={member.platform_id} ltr />
          <Detail label="البريد" value={member.email} ltr />
          <Detail label="الهاتف" value={member.phone} ltr />
          <Detail label="الدور" value={roleLabel(member)} />
          <Detail label="الوظيفة" value={member.position} />
          <Detail label="الحالة" value={member.is_active ? "نشط" : "موقوف"} />
          <Detail label="تاريخ الإضافة" value={formatDate(member.created_at)} />
          <Detail
            label="آخر دخول"
            value={member.last_login ? formatAbsoluteTime(member.last_login) : null}
          />
          <Detail
            label="حساب الدخول"
            value={member.auth_id ? "مرتبط" : "غير مرتبط"}
          />
          <Detail
            label="كلمة المرور"
            value={member.must_change_password ? "تغيير مطلوب" : "مستقرة"}
          />
          <Detail
            label="المقررات"
            value={
              member.coursesTotal === null
                ? null
                : `${formatCount(member.coursesTotal)} (${formatCount(
                    member.coursesActive ?? 0,
                  )} نشط)`
            }
          />
        </dl>
      </section>

      <section className="mt-5" aria-label="المقررات المسندة">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-az-ink">المقررات المسندة</h3>
          {courses ? (
            <Pill tone="neutral" size="sm">
              {formatCount(courses.length)}
            </Pill>
          ) : null}
        </div>

        {courses === null ? (
          <div className="mt-2 space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : coursesError ? (
          <EmptyState
            icon={RefreshCw}
            title="تعذّر تحميل المقررات"
            description="أعد المحاولة لقراءة المقررات المسندة."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => void reloadCourses()}
              >
                إعادة المحاولة
              </Button>
            }
          />
        ) : courses.length === 0 ? (
          <p className="mt-2 rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-4 text-center text-xs text-az-muted">
            لا توجد مقررات مسندة لهذا الموظف.
          </p>
        ) : (
          <>
            <ul className="mt-2 divide-y divide-az-line rounded-az-sm border border-az-line">
              {activeCourses.map((course) => (
                <li
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold text-az-ink">
                      {course.title || `مقرر #${course.id}`}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-az-muted">
                      <span lang="en" dir="ltr">
                        {course.code || "—"}
                      </span>
                      {" · "}
                      {TRACK_LABELS[course.track] ?? course.track}
                      {course.level
                        ? ` · المستوى ${LEVEL_LABELS[course.level] ?? course.level}`
                        : ""}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-az-muted">
                      {formatCount(course.students_active ?? 0)} طالب نشط
                    </span>
                    <Pill tone="success" size="sm" dot>
                      نشط
                    </Pill>
                  </span>
                </li>
              ))}
            </ul>
            {archivedCourses.length > 0 ? (
              <ul className="mt-2 divide-y divide-az-line rounded-az-sm border border-az-line opacity-80">
                {archivedCourses.map((course) => (
                  <li
                    key={course.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-az-ink">
                        {course.title || `مقرر #${course.id}`}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-az-muted">
                        <span lang="en" dir="ltr">
                          {course.code || "—"}
                        </span>
                      </span>
                    </span>
                    <Pill tone="neutral" size="sm" dot>
                      مؤرشف
                    </Pill>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>

      <section className="mt-5 rounded-az-md border border-az-line p-3">
        <h3 className="text-xs font-bold text-az-ink">إعادة تعيين كلمة المرور</h3>
        <p className="mt-1 text-[11px] leading-5 text-az-muted">
          تعيين كلمة مرور مؤقتة تُعرض مرة واحدة وتُلزم التغيير عند الدخول.
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={() => void resetPassword()}
          disabled={busy || !member.auth_id}
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          إعادة تعيين كلمة المرور
        </Button>
        {!member.auth_id ? (
          <p className="mt-1.5 text-[10px] text-az-muted">
            لا يوجد حساب دخول مرتبط بهذا الموظف.
          </p>
        ) : null}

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
              className="mt-1"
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
      </section>

      <section className="mt-3 flex flex-wrap gap-2" aria-label="إدارة الحساب">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void toggleActive()}
          disabled={toggleBusy || busy}
        >
          {toggleBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {active ? "تعطيل الحساب" : "تفعيل الحساب"}
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => setDeleteOpen(true)}
          disabled={busy}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          حذف نهائي
        </Button>
      </section>

      {deleteOpen ? (
        <DeleteUserDialog
          user={member}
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
