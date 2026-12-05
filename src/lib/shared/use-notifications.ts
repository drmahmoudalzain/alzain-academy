"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchNotifications,
  markNotificationRead,
  markNotificationsRead,
  type AppNotification,
} from "./notifications";

export type NotificationsStatus = "loading" | "ready" | "error";

export function useNotifications(userId: number | null) {
  const [status, setStatus] = useState<NotificationsStatus>("loading");
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    let active = true;

    void fetchNotifications()
      .then((data) => {
        if (!active) return;
        setItems(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchNotifications();
      setItems(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  const markRead = useCallback(
    async (notification: AppNotification) => {
      if (!userId || notification.is_read) return;

      setItems((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, is_read: true } : item,
        ),
      );

      try {
        await markNotificationRead(
          userId,
          notification.id,
          notification.is_starred,
        );
      } catch (error) {
        setItems((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, is_read: false } : item,
          ),
        );
        throw error;
      }
    },
    [userId],
  );

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    const unread = items.filter((item) => !item.is_read);
    if (unread.length === 0) return;

    setItems((current) =>
      current.map((item) => ({ ...item, is_read: true })),
    );

    try {
      await markNotificationsRead(
        userId,
        unread.map((item) => ({
          id: item.id,
          is_starred: item.is_starred,
        })),
      );
    } catch (error) {
      const unreadIds = new Set(unread.map((item) => item.id));
      setItems((current) =>
        current.map((item) =>
          unreadIds.has(item.id) ? { ...item, is_read: false } : item,
        ),
      );
      throw error;
    }
  }, [items, userId]);

  return { status, items, refresh, markRead, markAllRead };
}
