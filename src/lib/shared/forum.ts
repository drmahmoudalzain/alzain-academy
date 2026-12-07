import { getSupabaseClient } from "@/lib/supabase";

export type ForumRoom = {
  id: number;
  name: string;
  kind: string;
  course_id: number | null;
  course_title: string | null;
  course_code: string | null;
  created_at: string;
};

export type ForumMessage = {
  id: number;
  room_id: number;
  user_id: number;
  author_name: string | null;
  body: string;
  created_at: string;
};

export type ForumPostResult =
  | { ok: true; message: ForumMessage }
  | { ok: false; error: string };

function forumError(code: string): string {
  switch (code) {
    case "not_authenticated":
      return "انتهت جلستك، سجّل الدخول من جديد.";
    case "empty":
      return "اكتب نص الرسالة أولًا.";
    case "too_long":
      return "الرسالة أطول من الحد المسموح (2000 حرف).";
    case "forbidden":
      return "لا تملك صلاحية النشر في هذه الغرفة.";
    case "rate_limited":
      return "أرسلت رسائل كثيرة. انتظر دقيقة ثم أعد المحاولة.";
    case "daily_limit":
      return "تجاوزت الحد اليومي للنشر. حاول غدًا.";
    case "not_found":
      return "لم تُعثر على الرسالة.";
    default:
      return "تعذّر تنفيذ العملية. حاول مرة أخرى.";
  }
}

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchForumRooms(): Promise<ForumRoom[]> {
  const supabase = getSupabaseClient();

  const { data: rooms, error } = await supabase
    .from("chat_rooms")
    .select("id, name, kind, course_id, created_at")
    .order("kind", { ascending: false })
    .order("id");

  if (error) {
    throw new Error("تعذّر تحميل غرف المنتدى.");
  }

  const roomList = rooms ?? [];
  const courseIds = [
    ...new Set(
      roomList
        .map((room) => room.course_id)
        .filter((id): id is number => typeof id === "number"),
    ),
  ];

  const courseMap = new Map<
    number,
    { title: string; code: string }
  >();

  if (courseIds.length > 0) {
    const { data: courses } = await supabase
      .from("courses")
      .select("id, title, code")
      .in("id", courseIds);

    for (const course of courses ?? []) {
      courseMap.set(course.id, {
        title: course.title,
        code: course.code,
      });
    }
  }

  return roomList.map((room) => {
    const course = room.course_id
      ? courseMap.get(room.course_id)
      : null;

    return {
      id: room.id,
      name: room.name,
      kind: room.kind,
      course_id: room.course_id,
      course_title: course?.title ?? null,
      course_code: course?.code ?? null,
      created_at: room.created_at,
    };
  });
}

export async function fetchForumMessages(
  roomId: number,
): Promise<ForumMessage[]> {
  const { data, error } = await getSupabaseClient()
    .from("chat_messages")
    .select("id, room_id, user_id, author_name, body, created_at")
    .eq("room_id", roomId)
    .order("id", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error("تعذّر تحميل رسائل المنتدى.");
  }

  return (data ?? []).reverse().map((message) => ({
    id: message.id,
    room_id: message.room_id,
    user_id: numberValue(message.user_id),
    author_name: textOrNull(message.author_name),
    body: message.body,
    created_at: message.created_at,
  }));
}

function normalizePostedMessage(raw: unknown): ForumMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = numberValue(row.id);
  if (!id) return null;
  return {
    id,
    room_id: numberValue(row.room_id),
    user_id: numberValue(row.user_id),
    author_name: textOrNull(row.author_name),
    body: String(row.body ?? ""),
    created_at: String(row.created_at ?? ""),
  };
}

export async function postForumMessage(
  roomId: number,
  body: string,
): Promise<ForumPostResult> {
  const { data, error } = await getSupabaseClient().rpc("forum_post_message", {
    p_room_id: roomId,
    p_body: body,
  });

  if (error) {
    return { ok: false, error: "تعذّر إرسال الرسالة. حاول مرة أخرى." };
  }

  const payload = (data ?? {}) as {
    ok?: boolean;
    error?: string;
    message?: unknown;
  };

  if (payload.ok !== true) {
    return { ok: false, error: forumError(String(payload.error ?? "")) };
  }

  const message = normalizePostedMessage(payload.message);
  if (!message) {
    return { ok: false, error: "تعذّر قراءة الرسالة المرسلة." };
  }

  return { ok: true, message };
}

export async function deleteForumMessage(
  messageId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "forum_delete_message",
    { p_message_id: messageId },
  );

  if (error) {
    return { ok: false, error: "تعذّر حذف الرسالة. حاول مرة أخرى." };
  }

  const payload = (data ?? {}) as { ok?: boolean; error?: string };
  if (payload.ok !== true) {
    return { ok: false, error: forumError(String(payload.error ?? "")) };
  }

  return { ok: true };
}
