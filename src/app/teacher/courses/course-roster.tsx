"use client";

import { Users, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonTable } from "@/components/ui/skeleton";
import {
  fetchCourseRoster,
  type CourseRosterData,
  type CourseRosterStudent,
  type TeacherCourseItem,
} from "@/lib/teacher/courses";
import { formatCount } from "@/lib/owner/format";

function letterTone(letter: string): PillTone {
  if (letter.startsWith("A")) return "success";
  if (letter.startsWith("B")) return "info";
  if (letter.startsWith("C")) return "warning";
  return "danger";
}

const COLUMNS: TableColumn<CourseRosterStudent>[] = [
  {
    header: "الطالب",
    primary: true,
    cell: (student) => (
      <span className="block">
        <span className="block font-semibold">{student.name || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {student.platform_id || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "الرقم الجامعي",
    cell: (student) => (
      <span lang="en" dir="ltr">
        {student.university_id || "—"}
      </span>
    ),
  },
  {
    header: "الحضور",
    cell: (student) => `${formatCount(student.attendance_pct)}%`,
  },
  {
    header: "النهائي",
    cell: (student) => `${formatCount(student.final_pct)}%`,
  },
  {
    header: "التقدير",
    cell: (student) => (
      <Pill tone={letterTone(student.letter)} size="sm">
        {student.letter || "—"}
      </Pill>
    ),
  },
  {
    header: "النقاط",
    cell: (student) => formatCount(student.points),
  },
];

type CourseRosterModalProps = {
  course: TeacherCourseItem;
  onClose: () => void;
};

export function CourseRosterModal({
  course,
  onClose,
}: CourseRosterModalProps) {
  const [data, setData] = useState<CourseRosterData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let active = true;

    void fetchCourseRoster(course.id)
      .then((result) => {
        if (!active) return;
        setData(result);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [course.id]);

  return (
    <Modal
      open
      onClose={onClose}
      title={course.title || "طلاب المقرر"}
      description={`${course.code || "—"} · طلاب المقرر ونتائجهم`}
      size="lg"
      footer={<Button onClick={onClose}>إغلاق</Button>}
    >
      <div className="space-y-4">
        {status === "error" ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل الطلاب"
            description="تحقّق من الاتصال ثم أعد فتح المقرر."
          />
        ) : data === null ? (
          <SkeletonTable rows={5} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
                <p className="text-[11px] text-az-muted">الطلاب</p>
                <p className="mt-0.5 text-lg font-bold text-az-ink">
                  {formatCount(data.stats.students)}
                </p>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
                <p className="text-[11px] text-az-muted">المتوسط</p>
                <p className="mt-0.5 text-lg font-bold text-az-ink">
                  {formatCount(data.stats.average)}%
                </p>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
                <p className="text-[11px] text-az-muted">المحاضرات</p>
                <p className="mt-0.5 text-lg font-bold text-az-ink">
                  {formatCount(data.stats.lectures)}
                </p>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
                <p className="text-[11px] text-az-muted">الاختبارات</p>
                <p className="mt-0.5 text-lg font-bold text-az-ink">
                  {formatCount(data.stats.exams)}
                </p>
              </div>
            </div>

            <ResponsiveTable
              columns={COLUMNS}
              rows={data.students}
              getRowKey={(student) => String(student.id)}
              caption="طلاب المقرر ونتائجهم"
              emptyState="لا يوجد طلاب مسجلون في هذا المقرر."
            />

            {data.students.length === 0 ? (
              <p className="flex items-center justify-center gap-2 text-xs text-az-muted">
                <Users className="h-4 w-4" aria-hidden="true" />
                لم يُسجَّل أي طالب بعد.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Modal>
  );
}
