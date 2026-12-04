"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/owner/format";
import type { OwnerSetting } from "@/lib/owner/settings";
import { useOwnerSettings } from "@/lib/owner/use-owner-settings";

const SETTING_LABELS: Record<string, string> = {
  course_target_points: "النقاط المستهدفة للمقرر",
  course_pass_points: "حد النجاح الإداري",
  academy_name: "اسم الأكاديمية",
  support_email: "بريد الدعم",
  support_phone: "هاتف الدعم",
};

function settingLabel(setting: OwnerSetting): string {
  if (setting.key && SETTING_LABELS[setting.key]) {
    return SETTING_LABELS[setting.key];
  }
  return setting.key || "إعداد بدون مفتاح";
}

const COLUMNS: TableColumn<OwnerSetting>[] = [
  {
    header: "الإعداد",
    primary: true,
    cell: (setting) => (
      <span className="block">
        <span className="block font-semibold">{settingLabel(setting)}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {setting.key || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "القيمة",
    cell: (setting) => (
      <span className="break-all text-xs text-az-ink">
        {setting.value || "—"}
      </span>
    ),
  },
];

export function SettingsPage() {
  const { status, settings, refresh } = useOwnerSettings();
  const [query, setQuery] = useState("");

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return settings;

    return settings.filter((setting) =>
      `${setting.key ?? ""} ${setting.value ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }, [settings, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الإعدادات</h2>
          <p className="mt-1 text-xs text-az-muted">
            إعدادات المنصة العامة (قراءة فقط).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="info" size="md">
            قراءة فقط
          </Pill>
          <Button
            variant="outline"
            onClick={() => void refresh()}
            disabled={loading}
            aria-busy={loading}
          >
            <RefreshCw
              className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
              aria-hidden="true"
            />
            تحديث
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>إعدادات المنصة</CardTitle>
          {status === "ready" ? (
            <Pill tone="neutral" size="sm">
              {formatCount(filtered.length)} من {formatCount(settings.length)}
            </Pill>
          ) : null}
        </CardHeader>

        <CardContent>
          <SearchInput
            label="بحث في الإعدادات"
            placeholder="بحث بالمفتاح أو القيمة…"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="mt-4">
            {loading ? (
              <SkeletonTable rows={6} />
            ) : status === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل الإعدادات"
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
                getRowKey={(setting) => setting.key ?? "—"}
                caption="إعدادات المنصة العامة"
                emptyState={
                  settings.length === 0
                    ? "لا توجد إعدادات مسجلة."
                    : "لا توجد نتائج مطابقة للبحث."
                }
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
