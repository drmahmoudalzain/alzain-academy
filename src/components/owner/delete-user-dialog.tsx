"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/owner/format";
import {
  invokeOwnerAdmin,
  ownerAdminResponseError,
} from "@/lib/owner/admin";
import { getSupabaseClient } from "@/lib/supabase";

const COUNT_LABELS: Record<string, string> = {
  enrollments: "التسجيلات",
  grades: "الدرجات",
  attendance: "الحضور",
  points: "النقاط",
  notifications: "الإشعارات",
  courses: "المقررات المسندة",
  publications: "المؤلفات",
};

type PreflightData = {
  blockers: string[];
  counts: Record<string, number>;
};

export function DeleteUserDialog({
  user,
  onClose,
  onDeleted,
}: {
  user: { id: number; name: string };
  onClose: () => void;
  onDeleted: (message: string) => void;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [preflight, setPreflight] = useState<PreflightData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const { data, error: rpcError } = await getSupabaseClient().rpc(
          "management_preflight_delete_user",
          { p_user_id: user.id },
        );
        if (!active) return;
        if (rpcError) {
          setError("تعذّر فحص ارتباطات المستخدم.");
          setStatus("error");
          return;
        }
        const raw = data as {
          ok?: boolean;
          error?: string;
          data?: {
            blockers?: unknown;
            counts?: Record<string, unknown>;
          };
        } | null;
        if (raw?.ok !== true) {
          setError(String(raw?.error ?? "تعذّر فحص ارتباطات المستخدم."));
          setStatus("error");
          return;
        }
        const counts = raw.data?.counts ?? {};
        setPreflight({
          blockers: Array.isArray(raw.data?.blockers)
            ? raw.data.blockers.map(String)
            : [],
          counts: Object.fromEntries(
            Object.entries(counts).map(([key, value]) => [
              key,
              Number(value ?? 0) || 0,
            ]),
          ),
        });
        setStatus("ready");
      } catch {
        if (!active) return;
        setError("تعذّر فحص ارتباطات المستخدم.");
        setStatus("error");
      }
    })();

    return () => {
      active = false;
    };
  }, [user.id]);

  async function confirmDelete(force = false) {
    if (busy || !preflight) return;
    if (!force && preflight.blockers.length > 0) {
      setError(preflight.blockers.join("، "));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await invokeOwnerAdmin({
        op: "delete_user",
        user_id: user.id,
        force,
      });

      if (result.ok !== true) {
        const data = result.data as { auth_id?: string } | undefined;
        if (result.code === "retry_finalize" && data?.auth_id) {
          const retry = await getSupabaseClient().rpc(
            "management_delete_user_finalize",
            {
              p_user_id: user.id,
              p_expected_auth_id: data.auth_id,
            },
          );
          const retryRaw = retry.data as { ok?: boolean } | null;
          if (!retry.error && retryRaw?.ok === true) {
            onDeleted(`تم حذف «${user.name}» نهائيًا.`);
            return;
          }
        }
        setError(ownerAdminResponseError(result));
        return;
      }

      onDeleted(`تم حذف «${user.name}» نهائيًا.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title="حذف المستخدم نهائيًا"
      description={user.name}
      size="sm"
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            إلغاء
          </Button>
          <Button
            variant="danger"
            onClick={() => void confirmDelete(false)}
            disabled={busy || status !== "ready" || preflight?.blockers.length !== 0}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            حذف نهائي
          </Button>
          {preflight && preflight.blockers.length > 0 ? (
            <Button
              variant="danger"
              onClick={() => void confirmDelete(true)}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف مع البيانات المرتبطة
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-3">
        <p className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger">
          لا يمكن التراجع عن الحذف. سيُحذف حساب الدخول والملف الشخصي.
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            {error}
          </p>
        ) : null}

        {status === "loading" ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : status === "error" ? (
          <p className="text-xs leading-6 text-az-muted">
            أعد فتح النافذة للمحاولة مرة أخرى.
          </p>
        ) : preflight ? (
          <>
            <div className="grid grid-cols-2 gap-2 text-center">
              {Object.entries(COUNT_LABELS).map(([key, label]) => (
                <div
                  key={key}
                  className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5"
                >
                  <p className="text-[10px] text-az-muted">{label}</p>
                  <p className="mt-0.5 text-sm font-bold text-az-ink">
                    {formatCount(preflight.counts[key] ?? 0)}
                  </p>
                </div>
              ))}
            </div>

            {preflight.blockers.length > 0 ? (
              <div className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-6 text-az-danger">
                <p className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  الحذف العادي غير متاح
                </p>
                <ul className="mt-1 list-inside list-disc">
                  {preflight.blockers.map((blocker) => (
                    <li key={blocker}>{blocker}</li>
                  ))}
                </ul>
                <p className="mt-2 font-bold">
                  يمكنك الحذف مع البيانات المرتبطة، وسيُحذف معه كل ما يخص هذا
                  المستخدم: المقررات والمحاضرات والاختبارات والدرجات والنقاط
                  والمؤلفات. لا يمكن التراجع.
                </p>
              </div>
            ) : (
              <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs leading-5 text-az-warn">
                لا توجد ارتباطات مانعة. يمكن الحذف النهائي.
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {preflight.blockers.length > 0 ? (
                <Pill tone="danger" size="sm">
                  محظور
                </Pill>
              ) : (
                <Pill tone="success" size="sm">
                  جاهز للحذف
                </Pill>
              )}
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
