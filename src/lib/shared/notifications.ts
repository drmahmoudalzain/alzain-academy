import { getSupabaseClient } from "@/lib/supabase";

export type AppNotification = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  audience: string;
  course_id: number | null;
  course_title: string | null;
  creator_name: string;
  created_at: string;
  is_read: boolean;
  is_starred: boolean;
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

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await getSupabaseClient().rpc("my_notifications");

  if (error) {
    throw new Error("تعذّر تحميل الإشعارات.");
  }

  return (data ?? []).map((item) => ({
    id: numberValue(item.id),
    type: String(item.type ?? "system"),
    title: String(item.title ?? ""),
    body: textOrNull(item.body),
    link: textOrNull(item.link),
    audience: String(item.audience ?? "all"),
    course_id:
      item.course_id === null ? null : numberValue(item.course_id),
    course_title: textOrNull(item.course_title),
    creator_name: String(item.creator_name ?? "إدارة المنصة"),
    created_at: String(item.created_at ?? ""),
    is_read: item.is_read === true,
    is_starred: item.is_starred === true,
  }));
}

export async function markNotificationRead(
  userId: number,
  notificationId: number,
  starred: boolean,
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("notification_reads")
    .upsert(
      {
        notification_id: notificationId,
        user_id: userId,
        read_at: new Date().toISOString(),
        starred,
      },
      { onConflict: "notification_id,user_id" },
    );

  if (error) {
    throw new Error("تعذّر تعليم الإشعار كمقروء.");
  }
}

export async function markNotificationsRead(
  userId: number,
  items: Array<{ id: number; is_starred: boolean }>,
): Promise<void> {
  if (items.length === 0) return;
  const readAt = new Date().toISOString();

  const { error } = await getSupabaseClient()
    .from("notification_reads")
    .upsert(
      items.map((item) => ({
        notification_id: item.id,
        user_id: userId,
        read_at: readAt,
        starred: item.is_starred,
      })),
      { onConflict: "notification_id,user_id" },
    );

  if (error) {
    throw new Error("تعذّر تعليم الإشعارات كمقروءة.");
  }
}
