"use client";

import { RefreshCw, WifiOff } from "lucide-react";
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
import { SkeletonTable } from "@/components/ui/skeleton";
import { formatCount, formatDate } from "@/lib/owner/format";
import { useOwnerUsers } from "@/lib/owner/use-owner-users";
import type { OwnerUser } from "@/lib/owner/users";

const ROLE_LABELS: Record<string, string> = {
  owner: "مالك",
  teacher: "أستاذ",
  assistant: "مساعد",
  student: "طالب",
};

function roleLabel(user: OwnerUser): string {
  if (
    user.role === "teacher" &&
    user.platform_id?.trim().toUpperCase().startsWith("AD")
  ) {
    return "مالك";
  }

  return ROLE_LABELS[user.role] ?? (user.role || "—");
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <Pill tone={active ? "success" : "danger"} size="sm" dot>
      {active ? "نشط" : "موقوف"}
    </Pill>
  );
}

const COLUMNS: TableColumn<OwnerUser>[] = [
  {
    header: "الاسم والرمز",
    primary: true,
    cell: (user) => (
      <span className="block">
        <span className="block font-semibold">{user.name || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {user.platform_id || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "البريد",
    cell: (user) => (
      <span lang="en" dir="ltr">
        {user.email || "—"}
      </span>
    ),
  },
  {
    header: "الدور",
    cell: (user) => roleLabel(user),
  },
  {
    header: "الرقم الجامعي",
    cell: (user) => (
      <span lang="en" dir="ltr">
        {user.university_id || "—"}
      </span>
    ),
  },
  {
    header: "الحالة",
    cell: (user) => <StatusPill active={user.is_active} />,
  },
  {
    header: "تاريخ الإنشاء",
    cell: (user) => formatDate(user.created_at),
  },
];

export function UsersList() {
  const { status, users, refresh } = useOwnerUsers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [accountState, setAccountState] = useState("all");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return users.filter((user) => {
      if (role !== "all" && user.role !== role) {
        return false;
      }

      if (accountState === "active" && !user.is_active) {
        return false;
      }

      if (accountState === "suspended" && user.is_active) {
        return false;
      }

      if (search) {
        const haystack =
          `${user.name} ${user.email ?? ""} ${user.university_id ?? ""} ${user.platform_id ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }

      return true;
    });
  }, [users, query, role, accountState]);

  const loading = status === "loading";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المستخدمون</h2>
          <p className="mt-1 text-xs text-az-muted">
            ابحث وصفّي حسابات المنصة حسب الدور والحالة.
          </p>
        </div>
        <Pill tone="neutral" size="md">
          عرض فقط
        </Pill>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة المستخدمين</CardTitle>
          {status === "ready" ? (
            <Pill tone="neutral" size="sm">
              {formatCount(filtered.length)} من {formatCount(users.length)}
            </Pill>
          ) : null}
        </CardHeader>

        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <SearchInput
              wrapperClassName="sm:col-span-2 lg:col-span-2"
              label="بحث في المستخدمين"
              placeholder="بحث بالاسم أو البريد أو الرمز…"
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
              <option value="student">الطلاب</option>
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
            ) : status === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل المستخدمين"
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
              <ResponsiveTable
                columns={COLUMNS}
                rows={filtered}
                getRowKey={(user) => String(user.id)}
                caption="قائمة مستخدمي المنصة"
                emptyState="لا توجد نتائج مطابقة للبحث أو التصفية."
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
