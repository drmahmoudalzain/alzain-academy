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
