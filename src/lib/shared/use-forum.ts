"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchForumMessages,
  fetchForumRooms,
  type ForumMessage,
  type ForumRoom,
} from "./forum";

export type ForumStatus = "loading" | "ready" | "error";

export function useForum() {
  const [status, setStatus] = useState<ForumStatus>("loading");
  const [rooms, setRooms] = useState<ForumRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ForumMessage[] | null>(null);
  const [messagesError, setMessagesError] = useState(false);

  useEffect(() => {
    let active = true;

    void fetchForumRooms()
      .then((data) => {
        if (!active) return;
        setRooms(data);
        setStatus("ready");
        setActiveRoomId((current) => {
          if (current && data.some((room) => room.id === current)) {
            return current;
          }
          const general = data.find((room) => room.kind === "general");
          return general?.id ?? data[0]?.id ?? null;
        });
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeRoomId) return;

    let active = true;

    void fetchForumMessages(activeRoomId)
      .then((data) => {
        if (!active) return;
        setMessages(data);
        setMessagesError(false);
      })
      .catch(() => {
        if (!active) return;
        setMessages([]);
        setMessagesError(true);
      });

    return () => {
      active = false;
    };
  }, [activeRoomId]);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchForumRooms();
      setRooms(data);
      setStatus("ready");
      setActiveRoomId((current) => {
        if (current && data.some((room) => room.id === current)) {
          return current;
        }
        const general = data.find((room) => room.kind === "general");
        return general?.id ?? data[0]?.id ?? null;
      });
    } catch {
      setStatus("error");
    }
  }, []);

  const selectRoom = useCallback((roomId: number) => {
    setMessages(null);
    setMessagesError(false);
    setActiveRoomId(roomId);
  }, []);

  const refreshMessages = useCallback(async () => {
    if (!activeRoomId) return;
    setMessages(null);
    setMessagesError(false);
    try {
      const data = await fetchForumMessages(activeRoomId);
      setMessages(data);
    } catch {
      setMessages([]);
      setMessagesError(true);
    }
  }, [activeRoomId]);

  return {
    status,
    rooms,
    activeRoomId,
    activeRoom: rooms.find((room) => room.id === activeRoomId) ?? null,
    messages,
    messagesError,
    refresh,
    selectRoom,
    refreshMessages,
  };
}
