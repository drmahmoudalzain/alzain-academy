import { getSupabaseClient, supabaseEnv } from "@/lib/supabase";

export type AiConversation = {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  last_message: string;
  message_count: number;
};

export type AiMessage = {
  id: number;
  role: string;
  content: string;
  created_at: string;
};

export type AiSettings = {
  provider: string;
  model: string;
  enabled: boolean;
};

export type ChatReply =
  | { ok: true; message: AiMessage }
  | { ok: false; error: string; configured: boolean };

export const MAX_MESSAGE_CHARS = 8000;

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textValue(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

function normalizeMessage(row: unknown): AiMessage {
  const raw = (row ?? {}) as Record<string, unknown>;
  return {
    id: numberValue(raw.id),
    role: textValue(raw.role) || "assistant",
    content: textValue(raw.content),
    created_at: textValue(raw.created_at),
  };
}

function rpcError(error: { message?: string } | null): string {
  const message = error?.message ?? "";
  if (message.includes("not authenticated")) {
    return "انتهت جلستك، سجّل الدخول من جديد.";
  }
  if (message.includes("invalid message")) {
    return "الرسالة فارغة أو تتجاوز الحد المسموح.";
  }
  if (message.includes("conversation not found")) {
    return "لم تُعثر على المحادثة.";
  }
  return "تعذّر تنفيذ العملية. حاول مرة أخرى.";
}

export async function fetchAiConversations(): Promise<AiConversation[]> {
  const { data, error } = await getSupabaseClient().rpc("ai_conversations");

  if (error) {
    throw new Error("تعذّر تحميل المحادثات السابقة.");
  }

  return (data ?? []).map((row) => ({
    id: numberValue(row.id),
    title: textValue(row.title) || "محادثة",
    created_at: textValue(row.created_at),
    updated_at: textValue(row.updated_at),
    last_message: textValue(row.last_message),
    message_count: numberValue(row.message_count),
  }));
}

export async function fetchAiSettings(): Promise<AiSettings> {
  const { data, error } = await getSupabaseClient().rpc("ai_public_settings");

  if (error) {
    throw new Error("تعذّر تحميل إعدادات المساعد.");
  }

  const row = (data ?? [])[0] as Record<string, unknown> | undefined;

  return {
    provider: textValue(row?.provider) || "gemini",
    model: textValue(row?.model) || "gemini",
    enabled: row?.enabled === true,
  };
}

export async function fetchConversationMessages(
  conversationId: number,
): Promise<AiMessage[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "ai_conversation_messages",
    { p_conversation_id: conversationId },
  );

  if (error) {
    throw new Error("تعذّر تحميل رسائل المحادثة.");
  }

  return (data ?? []).map(normalizeMessage);
}

export async function createConversation(title: string): Promise<number> {
  const { data, error } = await getSupabaseClient().rpc(
    "ai_create_conversation",
    { p_title: title.slice(0, 60) },
  );

  if (error) {
    throw new Error(rpcError(error));
  }

  return numberValue(data);
}

export async function appendUserMessage(
  conversationId: number,
  content: string,
): Promise<AiMessage> {
  const { data, error } = await getSupabaseClient().rpc(
    "ai_append_user_message",
    { p_conversation_id: conversationId, p_content: content },
  );

  if (error) {
    throw new Error(rpcError(error));
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("تعذّر حفظ الرسالة.");
  }

  return normalizeMessage(row);
}

export async function deleteConversation(
  conversationId: number,
): Promise<void> {
  const { error } = await getSupabaseClient().rpc("ai_delete_conversation", {
    p_conversation_id: conversationId,
  });

  if (error) {
    throw new Error(rpcError(error));
  }
}

export async function clearAiHistory(): Promise<void> {
  const { error } = await getSupabaseClient().rpc("ai_clear_history");

  if (error) {
    throw new Error(rpcError(error));
  }
}

export async function deleteLastAssistantMessage(
  conversationId: number,
): Promise<void> {
  const { error } = await getSupabaseClient().rpc(
    "ai_delete_last_assistant_message",
    { p_conversation_id: conversationId },
  );

  if (error) {
    throw new Error(rpcError(error));
  }
}

/**
 * استدعاء Edge Function `ai-chat` بالجلسة الحالية.
 * تُترك مسؤولية كتابة رسالة المستخدم وحفظ رد المساعد للدالة نفسها.
 */
export async function requestAiReply(
  conversationId: number,
): Promise<ChatReply> {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    return {
      ok: false,
      error: "انتهت جلستك، سجّل الدخول من جديد.",
      configured: true,
    };
  }

  let response: Response;
  try {
    response = await fetch(`${supabaseEnv.url}/functions/v1/ai-chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseEnv.anonKey,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ conversationId }),
    });
  } catch {
    return {
      ok: false,
      error: "تعذّر الاتصال بالمساعد. تحقّق من اتصالك وحاول مرة أخرى.",
      configured: true,
    };
  }

  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    message?: string;
    data?: { message?: unknown };
  } | null;

  const payloadMessage =
    body?.message && typeof body.message === "object"
      ? (body.message as unknown)
      : body?.data?.message;

  if (!response.ok || body?.ok !== true) {
    if (body?.error === "ai_not_configured") {
      return {
        ok: false,
        error:
          "المساعد غير مُفعّل بعد. تواصل مع الإدارة لإضافة مفتاح الخدمة.",
        configured: false,
      };
    }

    return {
      ok: false,
      error:
        typeof body?.message === "string" && body.message
          ? body.message
          : "تعذّر الحصول على إجابة. حاول مرة أخرى.",
      configured: true,
    };
  }

  if (!payloadMessage) {
    return {
      ok: false,
      error: "لم يُرجع المساعد إجابة. حاول مرة أخرى.",
      configured: true,
    };
  }

  return { ok: true, message: normalizeMessage(payloadMessage) };
}
