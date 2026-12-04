"use client";

import {
  AlertTriangle,
  Check,
  Copy,
  History,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth/session";
import {
  formatAbsoluteTime,
  formatCount,
  formatRelativeTime,
} from "@/lib/owner/format";
import {
  MAX_MESSAGE_CHARS,
  type AiConversation,
  type AiMessage,
} from "@/lib/shared/ai";
import { useAiChat } from "@/lib/shared/use-ai-chat";

const SUGGESTIONS = [
  "اشرح لي الفرق بين العقد والإرادة المنفردة.",
  "لخّص أحكام المسؤولية التقصيرية في القانون المدني.",
  "أعطني خطة عملية للمراجعة قبل الاختبار.",
  "صغ لي مقدمة بحث في القانون الدستوري.",
];

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={index}
              dir="ltr"
              className="rounded bg-az-subtle px-1 py-0.5 font-mono text-[11px] text-az-ink"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function MessageBody({ content }: { content: string }) {
  const blocks = content.trim().split(/\n{2,}/).filter(Boolean);

  return (
    <div className="space-y-2 text-sm leading-7 text-az-ink">
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const isList = lines.every((line) => /^\s*[-•*]\s+/.test(line));

        if (isList) {
          return (
            <ul key={index} className="list-disc space-y-1 ps-5">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>
                  <InlineText text={line.replace(/^\s*[-•*]\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="whitespace-pre-wrap">
            <InlineText text={block} />
          </p>
        );
      })}
    </div>
  );
}

function MessageBubble({
  message,
  authorName,
  onCopy,
  copied,
}: {
  message: AiMessage;
  authorName: string;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const isUser = message.role === "user";

  return (
    <article
      className={cn(
        "flex gap-2.5 rounded-az-md border p-3",
        isUser
          ? "border-az-gold/25 bg-az-gold/10"
          : "border-az-line bg-az-surface",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold",
          isUser
            ? "bg-az-gold text-az-navy-deep"
            : "bg-az-navy text-az-gold-light",
        )}
      >
        {isUser ? authorName.trim().charAt(0) || "أ" : <Sparkles className="h-4 w-4" />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold text-az-ink">
            {isUser ? authorName : "المساعد القانوني"}
          </p>
          {message.created_at ? (
            <span className="text-[10px] text-az-muted">
              {formatAbsoluteTime(message.created_at)}
            </span>
          ) : null}
          {!isUser && onCopy ? (
            <button
              type="button"
              onClick={onCopy}
              className="ms-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
            >
              {copied ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              {copied ? "تم النسخ" : "نسخ"}
            </button>
          ) : null}
        </div>

        <div className="mt-1.5">
          <MessageBody content={message.content} />
        </div>
      </div>
    </article>
  );
}

function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="المساعد يكتب إجابة"
      className="flex items-center gap-2 rounded-az-md border border-az-line bg-az-surface p-3"
    >
      <span
        aria-hidden="true"
        className="grid h-8 w-8 place-items-center rounded-full bg-az-navy text-az-gold-light"
      >
        <Sparkles className="h-4 w-4" />
      </span>
      <span className="flex items-center gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-az-muted" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-az-muted [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-az-muted [animation-delay:300ms]" />
      </span>
      <span className="text-xs font-semibold text-az-muted">
        المساعد يكتب…
      </span>
    </div>
  );
}

export function AiAssistantPage() {
  const { profile } = useAuth();
  const {
    status,
    conversations,
    settings,
    configured,
    activeId,
    messages,
    messagesStatus,
    sending,
    notice,
    reload,
    newChat,
    openConversation,
    send,
    regenerate,
    removeConversation,
    clearHistory,
  } = useAiChat();

  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AiConversation | null>(
    null,
  );
  const [pendingClear, setPendingClear] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);

  function focusInput() {
    document.getElementById("ai-chat-input")?.focus();
  }

  useEffect(() => {
    const node = listRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, sending, messagesStatus]);

  const authorName = profile?.name?.trim() || "أنت";
  const activeConversation =
    conversations.find((item) => item.id === activeId) ?? null;
  const lastMessage = messages[messages.length - 1];
  const canRegenerate =
    lastMessage?.role === "assistant" && !sending && activeId !== null;

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || sending || !configured) return;

    setDraft("");
    void send(text);
    focusInput();
  }

  async function copyMessage(message: AiMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  function chooseSuggestion(text: string) {
    setDraft(text);
    focusInput();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* سجل المحادثات */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-az-gold" aria-hidden="true" />
            المحادثات
          </CardTitle>
          {status === "ready" ? (
            <Pill tone="neutral" size="sm">
              {formatCount(conversations.length)}
            </Pill>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            variant="gold"
            size="sm"
            fullWidth
            disabled={sending}
            onClick={() => {
              newChat();
              focusInput();
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            محادثة جديدة
          </Button>

          {status === "loading" ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : status === "error" ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل المحادثات"
              description="أعد المحاولة."
              action={
                <Button size="sm" variant="outline" onClick={() => void reload()}>
                  إعادة المحاولة
                </Button>
              }
            />
          ) : conversations.length === 0 ? (
            <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-4 text-center text-[11px] leading-5 text-az-muted">
              لا توجد محادثات سابقة. ابدأ بكتابة سؤالك.
            </p>
          ) : (
            <ul className="-mx-1 max-h-[46vh] space-y-1 overflow-y-auto px-1">
              {conversations.map((conversation) => {
                const active = conversation.id === activeId;
                return (
                  <li
                    key={conversation.id}
                    className={cn(
                      "group flex items-center gap-1 rounded-az-sm border transition-colors",
                      active
                        ? "border-az-gold/40 bg-az-gold/10"
                        : "border-transparent hover:border-az-line hover:bg-az-subtle",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => void openConversation(conversation.id)}
                      title={conversation.title}
                      aria-current={active ? "true" : undefined}
                      disabled={sending}
                      className="min-w-0 flex-1 px-2 py-2 text-start disabled:opacity-60"
                    >
                      <span className="flex items-center gap-2">
                        <MessageSquare
                          className="h-3.5 w-3.5 shrink-0 text-az-muted"
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-semibold text-az-ink">
                          {conversation.title}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 ps-5">
                        <span className="truncate text-[10px] text-az-muted">
                          {conversation.last_message || "محادثة جديدة"}
                        </span>
                        <span
                          className="ms-auto shrink-0 text-[10px] text-az-muted"
                          title={formatAbsoluteTime(conversation.updated_at)}
                        >
                          {formatRelativeTime(conversation.updated_at)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(conversation)}
                      disabled={sending}
                      aria-label={`حذف ${conversation.title}`}
                      className="me-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-az-muted transition-colors hover:bg-az-danger-bg hover:text-az-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {conversations.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              disabled={sending}
              className="text-az-danger hover:bg-az-danger-bg"
              onClick={() => setPendingClear(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              مسح كل السجل
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {/* المحادثة */}
      <Card className="flex min-h-[64vh] flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-az-gold" aria-hidden="true" />
            {activeConversation?.title || "المساعد الذكي"}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <Pill
              tone={settings.enabled ? "success" : "warning"}
              size="sm"
              dot
            >
              {settings.enabled ? "مفعّل" : "غير مفعّل"}
            </Pill>
            <Pill tone="navy" size="sm">
              <span dir="ltr">{settings.model || "gemini"}</span>
            </Pill>
            {canRegenerate ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void regenerate()}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                إعادة التوليد
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-3">
          {notice ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{notice}</span>
            </div>
          ) : null}

          {!configured ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs leading-5 text-az-warn"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                المساعد غير مُفعّل بعد. تواصل مع الإدارة لإضافة مفتاح الخدمة.
              </span>
            </div>
          ) : null}

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto pe-1"
            style={{ minHeight: "22rem", maxHeight: "46vh" }}
            aria-live="polite"
            aria-busy={sending || messagesStatus === "loading"}
          >
            {messagesStatus === "loading" ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-4/5" />
                <Skeleton className="h-24 w-4/5 ms-auto" />
                <Skeleton className="h-24 w-3/5" />
              </div>
            ) : messagesStatus === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل الرسائل"
                description="أعد فتح المحادثة للمحاولة من جديد."
                action={
                  activeId !== null ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void openConversation(activeId)}
                    >
                      <RefreshCw
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      إعادة المحاولة
                    </Button>
                  ) : undefined
                }
              />
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-az-md border border-dashed border-az-line bg-az-subtle px-4 py-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-az-navy/5 text-az-gold">
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-az-ink">
                  كيف أساعدك اليوم؟
                </h3>
                <p className="mt-1 max-w-md text-xs leading-5 text-az-muted">
                  اطرح سؤالك القانوني أو الدراسي، وسيقدّم المساعد إجابة
                  مختصرة مع تنبيه للرجوع إلى المصادر الأصلية.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => chooseSuggestion(suggestion)}
                      className="rounded-full border border-az-line bg-az-surface px-3 py-1.5 text-[11px] font-semibold text-az-muted transition-colors hover:border-az-gold/40 hover:text-az-ink"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  authorName={authorName}
                  copied={copiedId === message.id}
                  onCopy={
                    message.role === "assistant"
                      ? () => void copyMessage(message)
                      : undefined
                  }
                />
              ))
            )}

            {sending ? <TypingIndicator /> : null}
          </div>

          <form onSubmit={handleSubmit} className="space-y-2 border-t border-az-line pt-3">
            <label htmlFor="ai-chat-input" className="sr-only">
              رسالتك إلى المساعد
            </label>
            <Textarea
              id="ai-chat-input"
              rows={2}
              dir="auto"
              maxLength={MAX_MESSAGE_CHARS}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                configured
                  ? "اكتب سؤالك… (Enter للإرسال، Shift+Enter لسطر جديد)"
                  : "المساعد غير مُفعّل بعد"
              }
              disabled={sending || !configured}
              aria-describedby="ai-chat-hint"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="ai-chat-hint" className="text-[10px] text-az-muted">
                {formatCount(draft.length)} /{" "}
                {formatCount(MAX_MESSAGE_CHARS)} حرفًا
              </p>
              <Button
                type="submit"
                variant="gold"
                size="sm"
                disabled={sending || !configured || draft.trim().length === 0}
                aria-busy={sending}
              >
                {sending ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                {sending ? "جارٍ الإرسال…" : "إرسال"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="حذف المحادثة"
        description={pendingDelete?.title}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const target = pendingDelete;
                setPendingDelete(null);
                if (target) void removeConversation(target.id);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              حذف
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيتم حذف هذه المحادثة ورسائلها نهائيًا، ولا يمكن التراجع عن الحذف.
        </p>
      </Modal>

      <Modal
        open={pendingClear}
        onClose={() => setPendingClear(false)}
        title="مسح كل السجل"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingClear(false)}>
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setPendingClear(false);
                void clearHistory();
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              مسح الكل
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيتم حذف جميع محادثاتك ورسائلها نهائيًا. لا يمكن التراجع عن هذه
          العملية.
        </p>
      </Modal>
    </div>
  );
}
