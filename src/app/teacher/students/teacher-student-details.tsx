"use client";

import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { formatAbsoluteTime } from "@/lib/owner/format";
import type { TeacherStudent } from "@/lib/teacher/students";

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

const ACADEMIC_STATUS: Record<string, string> = {
  active: "نشط",
  graduated: "متخرج",
  archived: "مؤرشف",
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

type TeacherStudentDetailsProps = {
  student: TeacherStudent;
  onClose: () => void;
};

export function TeacherStudentDetails({
  student,
  onClose,
}: TeacherStudentDetailsProps) {
  return (
    <Modal
      open
      onClose={onClose}
      title={student.name || "بيانات الطالب"}
      description="ملف الطالب وتسجيلاته في مقرراتك."
      size="lg"
      footer={<Button onClick={onClose}>إغلاق</Button>}
    >
      <div className="space-y-5">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label="رمز المنصة" value={student.platform_id} ltr />
          <Detail label="البريد" value={student.email} ltr />
          <Detail label="الهاتف" value={student.phone} ltr />
          <Detail label="الرقم الجامعي" value={student.university_id} ltr />
          <Detail
            label="المسار"
            value={
              student.track
                ? (TRACK_LABELS[student.track] ?? student.track)
                : null
            }
          />
          <Detail
            label="المستوى"
            value={
              student.level
                ? (LEVEL_LABELS[student.level] ?? String(student.level))
                : null
            }
          />
          <Detail
            label="النوع"
            value={
              student.gender === "M"
                ? "ذكر"
                : student.gender === "F"
                  ? "أنثى"
                  : null
            }
          />
          <Detail
            label="الحالة"
            value={student.is_active ? "نشط" : "موقوف"}
          />
          <Detail
            label="الحالة الأكاديمية"
            value={
              ACADEMIC_STATUS[student.academic_status] ??
              student.academic_status
            }
          />
        </dl>

        <section aria-label="تسجيلات الطالب">
          <h3 className="text-sm font-bold text-az-ink">
            المقررات المسجَّلة
          </h3>

          {student.courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="لا توجد تسجيلات"
              description="لم يُسجَّل هذا الطالب في أي من مقرراتك."
            />
          ) : (
            <ul className="mt-2 divide-y divide-az-line rounded-az-sm border border-az-line">
              {student.courses.map((course) => (
                <li
                  key={course.course_id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-az-ink">
                      {course.course_title || "—"}
                    </span>
                    <span
                      lang="en"
                      dir="ltr"
                      className="block text-[11px] text-az-muted"
                    >
                      {course.course_code || "—"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {course.enrolled_at ? (
                      <span className="hidden text-[10px] text-az-muted sm:inline">
                        {formatAbsoluteTime(course.enrolled_at)}
                      </span>
                    ) : null}
                    <Pill
                      tone={
                        course.status === "active" ? "success" : "neutral"
                      }
                      size="sm"
                      dot
                    >
                      {course.status === "active" ? "نشط" : "موقوف"}
                    </Pill>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
