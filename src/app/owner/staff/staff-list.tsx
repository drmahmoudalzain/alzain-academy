"use client";

import {
  BookOpen,
  Eye,
  GraduationCap,
  RefreshCw,
  UserCog,
  Users,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatCount, formatDate } from "@/lib/owner/format";
import type { OwnerStaffMember } from "@/lib/owner/staff";
import { useOwnerStaff } from "@/lib/owner/use-owner-staff";
import { StaffDetailsModal } from "./staff-details";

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
      ? "مساعد"
      : member.role || "—";
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <Pill tone={active ? "success" : "danger"} size="sm" dot>
      {active ? "نشط" : "موقوف"}
    </Pill>
  );
}

function staffColumns(
  onOpen: (member: OwnerStaffMember) => void,
): TableColumn<OwnerStaffMember>[] {
  return [
    {
      header: "الاسم والرمز",
      primary: true,
      cell: (member) => (
        <button
          type="button"
          onClick={() => onOpen(member)}
          className="block w-full text-start"
          aria-label={`عرض تفاصيل ${member.name}`}
        >
          <span className="block font-semibold text-az-ink">
            {member.name || "—"}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {member.platform_id || "—"}
          </span>
        </button>
      ),
    },
    {
      header: "البريد",
      cell: (member) => (
        <span lang="en" dir="ltr">
          {member.email || "—"}
        </span>
      ),
    },
    {
      header: "الدور",
      cell: (member) => roleLabel(member),
    },
    {
      header: "الوظيفة",
      cell: (member) => member.position || "—",
    },
    {
      header: "الحالة",
      cell: (member) => <StatusPill active={member.is_active} />,
    },
    {
      header: "المقررات",
      cell: (member) =>
        member.coursesTotal === null ? (
          <span className="text-az-muted">—</span>
        ) : (
          <span>
            {formatCount(member.coursesTotal)}
            <span className="text-[11px] text-az-muted">
              {" "}
              ({formatCount(member.coursesActive)} نشط)
            </span>
          </span>
        ),
    },
    {
      header: "تاريخ الإنشاء",
      cell: (member) => formatDate(member.created_at),
    },
    {
      header: "إجراء",
      cell: (member) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onOpen(member)}
          className="whitespace-nowrap"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          التفاصيل
        </Button>
      ),
    },
  ];
}

export function StaffList() {
  const { status, staff, refresh } = useOwnerStaff();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [accountState, setAccountState] = useState("all");
  const [selected, setSelected] = useState<OwnerStaffMember | null>(null);

  const loading = status === "loading";
  const columns = staffColumns(setSelected);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return staff.filter((member) => {
      if (role !== "all" && member.role !== role) {
        return false;
      }

      if (accountState === "active" && !member.is_active) {
        return false;
      }

      if (accountState === "suspended" && member.is_active) {
        return false;
      }

      if (search) {
        const haystack =
          `${member.name} ${member.email ?? ""} ${member.position ?? ""} ${member.platform_id ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }

      return true;
    });
  }, [staff, query, role, accountState]);

  const summary = useMemo(() => {
    const teachers = staff.filter((member) => member.role === "teacher").length;
    const assistants = staff.filter(
      (member) => member.role === "assistant",
    ).length;
    const activeStaff = staff.filter((member) => member.is_active).length;
    const coursesKnown = staff.every(
      (member) => member.coursesTotal !== null,
    );
    const coursesTotal = coursesKnown
      ? staff.reduce((sum, member) => sum + (member.coursesTotal ?? 0), 0)
      : null;
    const coursesActive = coursesKnown
      ? staff.reduce((sum, member) => sum + (member.coursesActive ?? 0), 0)
      : null;

    return { teachers, assistants, activeStaff, coursesTotal, coursesActive };
  }, [staff]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-az-ink">الموظفون</h2>
        <p className="mt-1 text-xs text-az-muted">
          هيئة التدريس والمساعدون الإداريون، مع فلاتر الدور والحالة.
        </p>
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل الموظفين"
          description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="ملخص الموظفين">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي الموظفين"
                  value={formatCount(staff.length)}
                  hint={`النشطون: ${formatCount(summary.activeStaff)}`}
                  icon={Users}
                  tone="navy"
                />
                <StatCard
                  label="الأساتذة"
                  value={formatCount(summary.teachers)}
                  hint="هيئة التدريس"
                  icon={GraduationCap}
                  tone="gold"
                />
                <StatCard
                  label="المساعدون"
                  value={formatCount(summary.assistants)}
                  hint="الطاقم الإداري"
                  icon={UserCog}
                  tone="info"
                />
                <StatCard
                  label="المقررات المسندة"
                  value={formatCount(summary.coursesTotal)}
                  hint={
                    summary.coursesActive !== null
                      ? `النشطة: ${formatCount(summary.coursesActive)}`
                      : undefined
                  }
                  icon={BookOpen}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>قائمة الموظفين</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من {formatCount(staff.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <SearchInput
                  wrapperClassName="sm:col-span-2 lg:col-span-2"
                  label="بحث في الموظفين"
                  placeholder="بحث بالاسم أو البريد أو الوظيفة…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <Select
                  aria-label="تصفية حسب الدور"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                >
                  <option value="all">كل الأدوار</option>
                  <option value="teacher">الأساتذة</option>
                  <option value="assistant">المساعدون</option>
                </Select>

                <Select
                  aria-label="تصفية حسب الحالة"
                  value={accountState}
                  onChange={(event) => setAccountState(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="active">نشطون</option>
                  <option value="suspended">موقوفون</option>
                </Select>

                <Button
                  variant="outline"
                  onClick={() => void refresh()}
                  disabled={loading}
                  aria-busy={loading}
                  className="w-full"
                >
                  <RefreshCw
                    className={
                      loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"
                    }
                    aria-hidden="true"
                  />
                  تحديث
                </Button>
              </div>

              <div className="mt-4">
                {loading ? (
                  <SkeletonTable rows={6} />
                ) : (
                  <ResponsiveTable
                    columns={columns}
                    rows={filtered}
                    getRowKey={(member) => String(member.id)}
                    caption="قائمة أساتذة ومساعدي المنصة"
                    emptyState={
                      staff.length === 0
                        ? "لا يوجد موظفون مسجلون بعد."
                        : "لا توجد نتائج مطابقة للبحث أو التصفية."
                    }
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {selected ? (
        <StaffDetailsModal
          member={selected}
          onClose={() => setSelected(null)}
          onChanged={() => void refresh()}
        />
      ) : null}
    </div>
  );
}
