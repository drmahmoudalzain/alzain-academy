import {
  BookOpen,
  Download,
  FileBarChart,
  Inbox,
  LayoutDashboard,
  Plus,
  Users,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavSection } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pill, type PillTone } from "@/components/ui/pill";
import { ResponsiveTable, type TableColumn } from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonGroup, SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ModalDemo } from "./modal-demo";

type DemoCourse = {
  id: string;
  title: string;
  code: string;
  owner: string;
  status: "نشط" | "معلّق" | "مؤرشف";
};

const demoCourses: DemoCourse[] = [
  { id: "1", title: "أصول الفقه", code: "LAW-101", owner: "فريق المقررات", status: "نشط" },
  { id: "2", title: "القانون المدني", code: "LAW-201", owner: "فريق المقررات", status: "معلّق" },
  { id: "3", title: "مناهج البحث", code: "LAW-301", owner: "فريق المقررات", status: "مؤرشف" },
];

const statusTone: Record<DemoCourse["status"], PillTone> = {
  نشط: "success",
  معلّق: "warning",
  مؤرشف: "danger",
};

const demoColumns: TableColumn<DemoCourse>[] = [
  { header: "المقرر", primary: true, cell: (row) => row.title },
  {
    header: "الرمز",
    cell: (row) => (
      <span dir="ltr" className="font-mono text-xs">
        {row.code}
      </span>
    ),
  },
  { header: "المسؤول", cell: (row) => row.owner },
  {
    header: "الحالة",
    cell: (row) => (
      <Pill tone={statusTone[row.status]} dot>
        {row.status}
      </Pill>
    ),
  },
];

const nav: NavSection[] = [
  {
    title: "الرئيسية",
    items: [{ label: "لوحة التحكم", icon: "home", href: "/dashboard" }],
  },
  {
    title: "إدارة الأكاديمية",
    items: [
      { label: "الطلاب", icon: "users" },
      { label: "المقررات", icon: "courses" },
      { label: "المحاضرات", icon: "lectures" },
      { label: "التقارير", icon: "reports" },
    ],
  },
];

export default function DashboardPlaceholder() {
  return (
    <AppShell
      title="لوحة التحكم"
      subtitle="معاينة هيكل المنصة"
      portalLabel="بوابة المالك"
      nav={nav}
      backHref="/"
    >
      <section className="rounded-az-xl bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-lg sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
          <LayoutDashboard className="h-3.5 w-3.5" />
          لوحة المالك
        </span>
        <h2 className="mt-4 text-2xl font-bold sm:text-3xl">واجهة جديدة قيد النقل</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
          سيتم نقل تجربة منصة الزين الرقمية إلى هذه الواجهة، ثم ربطها ببيانات
          الأكاديمية. هذه صفحة تأكيد أن المشروع الجديد يعمل.
        </p>
      </section>

      <StatGrid className="mt-4">
        <StatCard label="الطلاب" value="—" icon={Users} tone="navy" />
        <StatCard label="المقررات" value="—" icon={BookOpen} tone="gold" />
        <StatCard label="المحاضرات" value="—" icon={Video} tone="info" />
        <StatCard label="التقارير" value="—" icon={FileBarChart} tone="success" />
      </StatGrid>

      <section className="mt-4 rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-az-ink">معاينة المكوّنات</h2>
          <Pill tone="gold" dot>
            أزرار وPills
          </Pill>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            إضافة طالب
          </Button>
          <Button variant="gold">
            <Download className="h-4 w-4" aria-hidden="true" />
            تصدير
          </Button>
          <Button variant="outline">تعديل</Button>
          <Button variant="ghost">إلغاء</Button>
          <Button variant="danger">حذف</Button>
          <Button variant="success">اعتماد</Button>
          <Button disabled>معطّل</Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Pill>افتراضي</Pill>
          <Pill tone="navy">كحلي</Pill>
          <Pill tone="gold" dot>
            ذهبي
          </Pill>
          <Pill tone="success" dot>
            نشط
          </Pill>
          <Pill tone="warning" dot>
            معلّق
          </Pill>
          <Pill tone="danger" dot>
            موقوف
          </Pill>
          <Pill tone="info">جديد</Pill>
          <Pill tone="gold" size="md">
            بوابة المالك
          </Pill>
        </div>
      </section>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>حقول النماذج</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              معاينة الحقل الافتراضي والمساعدة وحالة الخطأ.
            </p>
          </div>
          <Pill tone="info">UI-003</Pill>
        </CardHeader>
        <CardContent className="pt-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="demo-course"
              label="اسم المقرر"
              hint="يظهر للطلاب في قائمة المقررات."
              required
            >
              <Input
                id="demo-course"
                placeholder="مثال: أصول الفقه"
                aria-describedby="demo-course-hint"
              />
            </Field>

            <Field id="demo-portal" label="البوابة" hint="اختر البوابة التي ينتمي إليها الحساب.">
              <Select
                id="demo-portal"
                defaultValue="owner"
                aria-describedby="demo-portal-hint"
              >
                <option value="owner">المالك</option>
                <option value="teacher">الأستاذ</option>
                <option value="assistant">المساعد الإداري</option>
                <option value="student">الطالب</option>
              </Select>
            </Field>

            <Field id="demo-code" label="رمز المقرر" error="الرمز مطلوب ولا يقبل الفراغ.">
              <Input
                id="demo-code"
                placeholder="LAW-101"
                aria-invalid="true"
                aria-describedby="demo-code-error"
              />
            </Field>

            <Field id="demo-notes" label="ملاحظات" hint="اختياري.">
              <Textarea
                id="demo-notes"
                placeholder="ملاحظات إضافية عن المقرر…"
                aria-describedby="demo-notes-hint"
              />
            </Field>

            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button>حفظ</Button>
              <Button variant="outline">إلغاء</Button>
              <Button variant="ghost" disabled>
                غير متاح
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>تبويبات وبحث</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              تبويبات أفقية مع تنقل بلوحة المفاتيح، وبحث متجاوب.
            </p>
          </div>
          <Pill tone="navy">UI-004</Pill>
        </CardHeader>
        <CardContent className="pt-1">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              placeholder="ابحث عن طالب أو مقرر…"
              wrapperClassName="sm:max-w-xs"
            />
            <Button variant="outline" size="sm">
              تصفية
            </Button>
          </div>

          <Tabs defaultValue="overview">
            <TabsList aria-label="أقسام المعاينة">
              <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
              <TabsTrigger value="students">الطلاب</TabsTrigger>
              <TabsTrigger value="courses">المقررات</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <p className="text-sm leading-7 text-az-muted">
                لوحة تبويبات جاهزة للاستخدام في صفحات المقررات والنتائج
                والإعدادات، مع دعم RTL وحالات التركيز.
              </p>
            </TabsContent>
            <TabsContent value="students">
              <p className="text-sm leading-7 text-az-muted">
                محتوى تبويب الطلاب. سيُربط بقائمة الطلاب الفعلية في مهام
                الإدارة.
              </p>
            </TabsContent>
            <TabsContent value="courses">
              <p className="text-sm leading-7 text-az-muted">
                محتوى تبويب المقررات. سيُربط ببيانات المقررات لاحقًا.
              </p>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>جدول متجاوب</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              جدول على الديسكتوب، وبطاقات على الجوال. البيانات معاينة فقط.
            </p>
          </div>
          <Pill tone="gold">UI-005</Pill>
        </CardHeader>
        <CardContent className="pt-1">
          <ResponsiveTable
            caption="معاينة جدول المقررات"
            columns={demoColumns}
            rows={demoCourses}
            getRowKey={(row) => row.id}
          />
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>الحالات الموحدة</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              Empty / Skeleton / Modal موحّدة وقابلة لإعادة الاستخدام.
            </p>
          </div>
          <Pill tone="info">UI-006</Pill>
        </CardHeader>
        <CardContent className="space-y-4 pt-1">
          <ModalDemo />

          <div className="grid gap-3 md:grid-cols-2">
            <EmptyState
              icon={Inbox}
              title="لا توجد عناصر بعد"
              description="عند إضافة بيانات ستظهر هنا."
              action={
                <Button size="sm" variant="outline">
                  إضافة عنصر
                </Button>
              }
            />

            <SkeletonGroup className="grid gap-3">
              <SkeletonStatCard />
              <SkeletonTable rows={2} />
            </SkeletonGroup>
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
