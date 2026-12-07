"use client";

import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  generateTemporaryPassword,
  invokeOwnerAdmin,
  ownerAdminErrorMessage,
  setUserActive,
} from "@/lib/owner/admin";
import { formatCount, formatDate } from "@/lib/owner/format";
import { useOwnerUsers } from "@/lib/owner/use-owner-users";
import type { OwnerUser } from "@/lib/owner/users";
import { DeleteUserDialog } from "@/components/owner/delete-user-dialog";
import { UserFormModal, type UserFormSaveResult } from "./user-form";

const ROLE_LABELS: Record<string, string> = {
  owner: "مالك",
  teacher: "أستاذ",
  assistant: "مساعد",
  student: "طالب",
};

type PendingAction =
  | { kind: "toggle"; user: OwnerUser }
  | { kind: "reset"; user: OwnerUser }
  | { kind: "ensure"; user: OwnerUser };

type Credential = {
  userName: string;
  password: string;
  kind: "reset" | "ensure" | "created";
  platformId?: string;
};

type Notice = {
  kind: "success" | "error";
  text: string;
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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` || "؟";
}

type UserActionsProps = {
  user: OwnerUser;
  disabled: boolean;
  onEdit: (user: OwnerUser) => void;
  onToggle: (user: OwnerUser) => void;
  onReset: (user: OwnerUser) => void;
  onEnsure: (user: OwnerUser) => void;
  onDelete: (user: OwnerUser) => void;
};

function UserActions({
  user,
  disabled,
  onEdit,
  onToggle,
  onReset,
  onEnsure,
  onDelete,
}: UserActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => onEdit(user)}
        aria-label={`تعديل ${user.name}`}
        className="whitespace-nowrap"
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        تعديل
      </Button>

      <Button
        size="icon"
        variant="ghost"
        disabled={disabled}
        onClick={() => onToggle(user)}
        aria-label={`${user.is_active ? "تعطيل" : "تفعيل"} حساب ${user.name}`}
        title={user.is_active ? "تعطيل الحساب" : "تفعيل الحساب"}
      >
        {user.is_active ? (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </Button>

      <Button
        size="icon"
        variant="ghost"
        disabled={disabled}
        onClick={() => onReset(user)}
        aria-label={`إعادة تعيين كلمة مرور ${user.name}`}
        title="إعادة تعيين كلمة المرور"
      >
        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>

      {!user.auth_id ? (
        <Button
          size="icon"
          variant="ghost"
          disabled={disabled}
          onClick={() => onEnsure(user)}
          aria-label={`إنشاء حساب دخول ${user.name}`}
          title="إنشاء حساب دخول"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      ) : null}

      <Button
        size="icon"
        variant="ghost"
        disabled={disabled}
        onClick={() => onDelete(user)}
        aria-label={`حذف ${user.name}`}
        title="حذف"
        className="text-az-danger"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

const BASE_COLUMNS: TableColumn<OwnerUser>[] = [
  {
    header: "الاسم والرمز",
    primary: true,
    cell: (user) => (
      <span className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-navy/5 text-[10px] font-bold text-az-navy">
          {initials(user.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            {user.name || "—"}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="block text-[10px] font-medium text-az-muted"
          >
            {user.platform_id || "—"}
          </span>
        </span>
      </span>
    ),
  },
  {
    header: "البريد",
    hideOnCard: true,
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
    hideOnCard: true,
    cell: (user) => formatDate(user.created_at),
  },
];

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-az-md border border-az-line bg-az-surface px-3 py-2 shadow-az-sm">
      <p className="text-[10px] font-semibold text-az-muted">{label}</p>
      <p className="mt-0.5 text-lg font-bold text-az-ink">
        {formatCount(value)}
      </p>
    </div>
  );
}

function pendingTitle(pending: PendingAction | null): string {
  if (!pending) return "";
  if (pending.kind === "toggle") {
    return pending.user.is_active ? "تعطيل الحساب" : "تفعيل الحساب";
  }
  if (pending.kind === "reset") return "إعادة تعيين كلمة المرور";
  return "إنشاء حساب دخول";
}

function pendingBody(pending: PendingAction | null): string {
  if (!pending) return "";
  const name = pending.user.name;

  if (pending.kind === "toggle") {
    return pending.user.is_active
      ? `سيُعطّل حساب «${name}» وتُقطع جميع جلسات دخوله فورًا.`
      : `سيُفعّل حساب «${name}» ويستطيع الدخول من جديد.`;
  }

  if (pending.kind === "reset") {
    return `ستُنشأ كلمة مرور مؤقتة لحساب «${name}» وتُعرض مرة واحدة فقط.`;
  }

  return `سيُنشأ حساب دخول لحساب «${name}» بكلمة مرور مؤقتة تُعرض مرة واحدة فقط.`;
}

export function UsersList() {
  const { status, users, refresh } = useOwnerUsers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [accountState, setAccountState] = useState("all");
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [credential, setCredential] = useState<Credential | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OwnerUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OwnerUser | null>(null);

  const busy = busyUserId !== null;
  const activeUsers = users.filter((user) => user.is_active).length;
  const suspendedUsers = users.length - activeUsers;
  const staffUsers = users.filter((user) => user.role !== "student").length;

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

  const columns: TableColumn<OwnerUser>[] = [
    ...BASE_COLUMNS,
    {
      header: "إجراءات",
      cell: (user) => (
        <UserActions
          user={user}
          disabled={busy}
          onEdit={(target) => {
            setEditing(target);
            setFormOpen(true);
          }}
          onToggle={(target) => setPending({ kind: "toggle", user: target })}
          onReset={(target) => setPending({ kind: "reset", user: target })}
          onEnsure={(target) => setPending({ kind: "ensure", user: target })}
          onDelete={(target) => setDeleteTarget(target)}
        />
      ),
    },
  ];

  async function confirmPending() {
    if (!pending || busy) return;

    const { kind, user } = pending;
    setBusyUserId(user.id);
    setNotice(null);

    try {
      if (kind === "toggle") {
        const active = !user.is_active;
        const result = await setUserActive(user.id, active);

        if (!result.ok) {
          setPending(null);
          setNotice({ kind: "error", text: ownerAdminErrorMessage(result.code) });
          return;
        }

        setPending(null);
        setNotice({
          kind: "success",
          text: active
            ? `تم تفعيل حساب ${user.name}.`
            : `تم تعطيل حساب ${user.name} وقطع جلساته.`,
        });
        await refresh();
        return;
      }

      const password = generateTemporaryPassword();
      const result = await invokeOwnerAdmin({
        op: kind === "reset" ? "reset_password" : "ensure_auth",
        user_id: user.id,
        password,
      });

      if (result.ok !== true) {
        setPending(null);
        setNotice({
          kind: "error",
          text: ownerAdminErrorMessage(result.code ?? result.error),
        });
        return;
      }

      setPending(null);
      setCopied(false);
      setCredential({ userName: user.name, password, kind });
      await refresh();
    } finally {
      setBusyUserId(null);
    }
  }

  async function copyPassword() {
    if (!credential) return;

    try {
      await navigator.clipboard.writeText(credential.password);
      setCopied(true);
    } catch {
      setNotice({
        kind: "error",
        text: "تعذّر النسخ تلقائيًا. حدّد كلمة المرور وانسخها يدويًا.",
      });
    }
  }

  function handleFormSaved(result: UserFormSaveResult) {
    setFormOpen(false);
    setEditing(null);
    setPending(null);

    if (result.kind === "created") {
      setCopied(false);
      setCredential({
        userName: result.name,
        password: result.password,
        kind: "created",
        platformId: result.platformId,
      });
      setNotice({
        kind: "success",
        text: `تم إنشاء حساب ${result.name} برمز ${result.platformId}.`,
      });
    } else {
      setNotice(
        result.warning
          ? { kind: "error", text: result.warning }
          : { kind: "success", text: "تم حفظ التعديلات." },
      );
    }

    void refresh();
  }

  const loading = status === "loading";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المستخدمون</h2>
          <p className="mt-1 text-xs text-az-muted">
            ابحث وصفّي الحسابات، وأدر التفعيل وكلمات المرور وحسابات الدخول.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          إضافة مستخدم
        </Button>
      </div>

      {status === "ready" ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryTile label="إجمالي المستخدمين" value={users.length} />
          <SummaryTile label="الحسابات النشطة" value={activeUsers} />
          <SummaryTile label="الحسابات الموقوفة" value={suspendedUsers} />
          <SummaryTile label="الموظفون والأساتذة" value={staffUsers} />
        </div>
      ) : null}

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
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Field id="user-search" label="بحث">
              <SearchInput
                id="user-search"
                label="بحث في المستخدمين"
                placeholder="بحث بالاسم أو البريد أو الرمز…"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </Field>

            <Field id="user-role-filter" label="الدور">
              <Select
                id="user-role-filter"
                aria-label="تصفية حسب الدور"
                value={role}
                onChange={(event) => setRole(event.target.value)}
              >
                <option value="all">كل الأدوار</option>
                <option value="teacher">الأساتذة</option>
                <option value="assistant">المساعدون</option>
                <option value="student">الطلاب</option>
              </Select>
            </Field>

            <Field id="user-state-filter" label="الحالة">
              <Select
                id="user-state-filter"
                aria-label="تصفية حسب الحالة"
                value={accountState}
                onChange={(event) => setAccountState(event.target.value)}
              >
                <option value="all">كل الحالات</option>
                <option value="active">نشطون</option>
                <option value="suspended">موقوفون</option>
              </Select>
            </Field>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => void refresh()}
                disabled={loading || busy}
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
          </div>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "mt-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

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
                columns={columns}
                rows={filtered}
                getRowKey={(user) => String(user.id)}
                caption="قائمة مستخدمي المنصة"
                emptyState="لا توجد نتائج مطابقة للبحث أو التصفية."
              />
            )}
          </div>
        </CardContent>
      </Card>

      {formOpen ? (
        <UserFormModal
          user={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleFormSaved}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteUserDialog
          user={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(text) => {
            setDeleteTarget(null);
            setNotice({ kind: "success", text });
            void refresh();
          }}
        />
      ) : null}

      <Modal
        open={pending !== null}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        title={pendingTitle(pending)}
        closeOnBackdrop={!busy}
        closeOnEscape={!busy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPending(null)}
              disabled={busy}
            >
              إلغاء
            </Button>
            <Button
              variant={
                pending?.kind === "toggle" && pending.user.is_active
                  ? "danger"
                  : "gold"
              }
              onClick={() => void confirmPending()}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              تأكيد
            </Button>
          </>
        }
      >
        <p className="leading-7 text-az-muted">{pendingBody(pending)}</p>
      </Modal>

      <Modal
        open={credential !== null}
        onClose={() => setCredential(null)}
        title={
          credential?.kind === "created"
            ? "تم إنشاء حساب المستخدم"
            : credential?.kind === "ensure"
              ? "تم إنشاء حساب الدخول"
              : "تم تعيين كلمة مرور مؤقتة"
        }
        description={
          credential?.kind === "created"
            ? "انسخ رمز المنصة وكلمة المرور الآن؛ لن تُعرض مرة أخرى."
            : "انسخ كلمة المرور الآن؛ لن تُعرض مرة أخرى."
        }
        footer={<Button onClick={() => setCredential(null)}>تم</Button>}
      >
        <p className="text-sm leading-7 text-az-muted">
          {credential?.kind === "created"
            ? "أُنشئ حساب للمستخدم"
            : credential?.kind === "ensure"
              ? "أُنشئ حساب دخول للمستخدم"
              : "عُيّنت كلمة مرور مؤقتة للمستخدم"}{" "}
          <span className="font-bold text-az-ink">
            {credential?.userName}
          </span>
          .
        </p>

        {credential?.platformId ? (
          <div className="mt-3 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2.5">
            <p className="text-[11px] font-semibold text-az-muted">
              رمز المنصة
            </p>
            <code
              dir="ltr"
              className="mt-1 block select-all text-center text-sm font-bold tracking-[0.2em] text-az-ink"
            >
              {credential.platformId}
            </code>
          </div>
        ) : null}

        <div className="mt-3 rounded-az-sm border border-az-line bg-az-subtle px-3 py-3">
          <p className="text-[11px] font-semibold text-az-muted">
            كلمة المرور المؤقتة
          </p>
          <code
            dir="ltr"
            className="mt-1 block select-all text-center text-base font-bold tracking-[0.2em] text-az-ink"
          >
            {credential?.password}
          </code>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void copyPassword()}
          className="mt-3 w-full"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? "تم النسخ" : "نسخ كلمة المرور"}
        </Button>
      </Modal>
    </div>
  );
}
