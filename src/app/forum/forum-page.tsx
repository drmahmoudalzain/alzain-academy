"use client";

import {
  BookOpen,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Trash2,
  Users,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import {
  formatAbsoluteTime,
  formatCount,
  formatRelativeTime,
} from "@/lib/owner/format";
import { useForum } from "@/lib/shared/use-forum";
import type { ForumMessage } from "@/lib/shared/forum";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` || "؟";
}

export function ForumPage() {
  const { profile } = useAuth();
  const {
    status,
    rooms,
    activeRoom,
    messages,
    messagesError,
    refresh,
    selectRoom,
    refreshMessages,
    sendMessage,
    removeMessage,
  } = useForum();

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ForumMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loading = status === "loading";
  const canModerate =
    profile?.role === "owner" || profile?.role === "assistant";

  async function handleSend() {
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setSendError(null);
    try {
      const result = await sendMessage(body);
      if (!result.ok) {
        setSendError(result.error);
        return;
      }
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setSendError(null);
    try {
      const result = await removeMessage(pendingDelete.id);
      if (!result.ok) {
        setSendError(result.error);
        return;
      }
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المنتدى</h2>
          <p className="mt-1 text-xs text-az-muted">
            غرف النقاش العامة وغرف المقررات ورسائلها.
          </p>
        </div>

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

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل المنتدى"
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
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <Card>
            <CardHeader>
              <CardTitle>الغرف</CardTitle>
              {!loading ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(rooms.length)}
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : rooms.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="لا توجد غرف"
                  description="ستظهر غرف المنتدى بعد إنشائها."
                />
              ) : (
                <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto pe-1">
                  {rooms.map((room) => {
                    const active = room.id === activeRoom?.id;
                    return (
                      <li key={room.id}>
                        <button
                          type="button"
                          onClick={() => selectRoom(room.id)}
                          aria-pressed={active}
                          className={cn(
                            "flex w-full items-start gap-2 rounded-az-sm border px-2.5 py-2 text-start transition-colors",
                            active
                              ? "border-az-gold bg-az-gold/10"
                              : "border-az-line bg-az-surface hover:bg-az-subtle",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full",
                              room.kind === "general"
                                ? "bg-az-info/10 text-az-info"
                                : "bg-az-gold/10 text-az-gold-dark",
                            )}
                          >
                            {room.kind === "general" ? (
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <BookOpen
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-az-ink">
                              {room.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-az-muted">
                              {room.kind === "general"
                                ? "غرفة عامة"
                                : [room.course_code, room.course_title]
                                    .filter(Boolean)
                                    .join(" — ") || "غرفة مقرر"}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  {activeRoom?.name || "اختر غرفة لعرض الرسائل"}
                </CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  {activeRoom?.kind === "general"
                    ? "نقاش عام بين أعضاء المنصة"
                    : activeRoom
                      ? [activeRoom.course_code, activeRoom.course_title]
                          .filter(Boolean)
                          .join(" — ")
                      : "—"}
                </p>
              </div>
              {messages ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(messages.length)} رسالة
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              {!activeRoom ? (
                <EmptyState
                  icon={MessageSquare}
                  title="لا توجد غرفة محددة"
                  description="اختر غرفة من القائمة لعرض رسائلها."
                />
              ) : messages === null ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 w-3/4" />
                  <Skeleton className="ms-auto h-14 w-2/3" />
                  <Skeleton className="h-14 w-3/4" />
                </div>
              ) : messagesError ? (
                <EmptyState
                  icon={WifiOff}
                  title="تعذّر تحميل الرسائل"
                  description="أعد المحاولة لقراءة رسائل الغرفة."
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void refreshMessages()}
                    >
                      إعادة المحاولة
                    </Button>
                  }
                />
              ) : messages.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="لا توجد رسائل بعد"
                  description="ستظهر هنا رسائل هذه الغرفة."
                />
              ) : (
                <ul className="max-h-[55vh] space-y-3 overflow-y-auto pe-1">
                  {messages.map((message) => {
                    const isMe = message.user_id === profile?.id;
                    return (
                      <li
                        key={message.id}
                        className={cn(
                          "flex items-start gap-2",
                          isMe && "flex-row-reverse",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-bold",
                            isMe
                              ? "bg-az-gold/20 text-az-gold-dark"
                              : "bg-az-navy/5 text-az-navy",
                          )}
                        >
                          {initials(message.author_name || "عضو")}
                        </span>
                        <div
                          className={cn(
                            "max-w-[85%] rounded-az-md border px-3 py-2",
                            isMe
                              ? "border-az-gold/30 bg-az-gold/10"
                              : "border-az-line bg-az-subtle",
                          )}
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-[11px] font-bold text-az-ink">
                              {message.author_name || "عضو"}
                              {isMe ? " (أنت)" : ""}
                            </span>
                            <time
                              dateTime={message.created_at}
                              title={
                                message.created_at
                                  ? formatAbsoluteTime(message.created_at)
                                  : undefined
                              }
                              className="text-[10px] text-az-muted"
                            >
                              {message.created_at
                                ? formatRelativeTime(message.created_at)
                                : "—"}
                            </time>
                            {isMe || canModerate ? (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="ms-auto h-6 w-6 text-az-muted hover:text-az-danger"
                                onClick={() => setPendingDelete(message)}
                                aria-label={`حذف رسالة ${message.author_name || "عضو"}`}
                                title="حذف الرسالة"
                              >
                                <Trash2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </Button>
                            ) : null}
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-az-ink">
                            {message.body}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-4 border-t border-az-line pt-3">
                {sendError ? (
                  <p
                    role="alert"
                    className="mb-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
                  >
                    {sendError}
                  </p>
                ) : null}
                <Textarea
                  rows={2}
                  value={draft}
                  maxLength={2000}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="اكتب رسالتك إلى أعضاء المنصة…"
                  aria-label="نص رسالة المنتدى"
                  disabled={!activeRoom || sending}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] leading-5 text-az-muted">
                    رسالة عامة تظهر لجميع أعضاء المنصة. الحد 2000 حرف، و5
                    رسائل في الدقيقة.
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-az-muted" dir="ltr">
                      {formatCount(draft.length)} / 2000
                    </span>
                    <Button
                      size="sm"
                      onClick={() => void handleSend()}
                      disabled={sending || !draft.trim()}
                      aria-busy={sending}
                    >
                      {sending ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {sending ? "جارٍ الإرسال…" : "إرسال"}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
        title="حذف الرسالة"
        description="سيُحذف نص الرسالة نهائيًا من المنتدى."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={deleting}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleDelete()}
              disabled={deleting}
              aria-busy={deleting}
            >
              {deleting ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف
            </Button>
          </>
        }
      >
        <p className="text-sm leading-7 text-az-ink">
          هل تريد حذف رسالة{" "}
          <strong>{pendingDelete?.author_name || "عضو"}</strong>؟
        </p>
        {pendingDelete ? (
          <p className="mt-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs leading-6 text-az-muted">
            {pendingDelete.body.slice(0, 240)}
            {pendingDelete.body.length > 240 ? "…" : ""}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
