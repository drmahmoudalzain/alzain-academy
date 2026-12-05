"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  appendUserMessage,
  clearAiHistory,
  createConversation,
  deleteConversation,
  deleteLastAssistantMessage,
  fetchAiConversations,
  fetchAiSettings,
  fetchConversationMessages,
  requestAiReply,
  type AiConversation,
  type AiMessage,
  type AiSettings,
} from "./ai";

export type AiLoadStatus = "loading" | "ready" | "error";
export type MessagesStatus = "idle" | "loading" | "ready" | "error";

const EMPTY_SETTINGS: AiSettings = {
  provider: "gemini",
  model: "gemini",
  enabled: false,
};

export function useAiChat() {
  const [status, setStatus] = useState<AiLoadStatus>("loading");
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [settings, setSettings] = useState<AiSettings>(EMPTY_SETTINGS);
  const [configured, setConfigured] = useState(true);

  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [messagesStatus, setMessagesStatus] =
    useState<MessagesStatus>("idle");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const sendingRef = useRef(false);
  const openToken = useRef(0);

  useEffect(() => {
    let active = true;

    void Promise.all([fetchAiConversations(), fetchAiSettings()])
      .then(([list, aiSettings]) => {
        if (!active) return;
        setConversations(list);
        setSettings(aiSettings);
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

  const refreshConversations = useCallback(async () => {
    const list = await fetchAiConversations();
    setConversations(list);
  }, []);

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const [list, aiSettings] = await Promise.all([
        fetchAiConversations(),
        fetchAiSettings(),
      ]);
      setConversations(list);
      setSettings(aiSettings);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  const newChat = useCallback(() => {
    if (sendingRef.current) return;
    openToken.current += 1;
    setActiveId(null);
    setMessages([]);
    setMessagesStatus("idle");
    setNotice(null);
  }, []);

  const openConversation = useCallback(async (conversationId: number) => {
    if (sendingRef.current) return;
    const token = ++openToken.current;
    setActiveId(conversationId);
    setMessages([]);
    setMessagesStatus("loading");
    setNotice(null);

    try {
      const rows = await fetchConversationMessages(conversationId);
      if (token !== openToken.current) return;
      setMessages(rows);
      setMessagesStatus("ready");
    } catch (error) {
      if (token !== openToken.current) return;
      setMessagesStatus("error");
      setNotice(
        error instanceof Error
          ? error.message
          : "تعذّر فتح المحادثة.",
      );
    }
  }, []);

  const send = useCallback(
    async (text: string) => {
      const body = text.trim();
      if (!body || sendingRef.current) return;

      sendingRef.current = true;
      setSending(true);
      setNotice(null);

      try {
        let conversationId = activeId;

        if (conversationId === null) {
          conversationId = await createConversation(body);
          setActiveId(conversationId);
          setMessagesStatus("ready");
        }

        const userMessage = await appendUserMessage(conversationId, body);
        setMessages((current) => [...current, userMessage]);

        const reply = await requestAiReply(conversationId);

        if (reply.ok) {
          setConfigured(true);
          setMessages((current) => [...current, reply.message]);
        } else {
          if (!reply.configured) setConfigured(false);
          setNotice(reply.error);
        }

        await refreshConversations();
      } catch (error) {
        setNotice(
          error instanceof Error
            ? error.message
            : "تعذّر إرسال الرسالة. حاول مرة أخرى.",
        );
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [activeId, refreshConversations],
  );

  const regenerate = useCallback(async () => {
    if (sendingRef.current || activeId === null) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant") return;

    sendingRef.current = true;
    setSending(true);
    setNotice(null);

    try {
      await deleteLastAssistantMessage(activeId);
      setMessages((current) => current.slice(0, -1));

      const reply = await requestAiReply(activeId);
      if (reply.ok) {
        setConfigured(true);
        setMessages((current) => [...current, reply.message]);
      } else {
        if (!reply.configured) setConfigured(false);
        setNotice(reply.error);
      }

      await refreshConversations();
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "تعذّرت إعادة التوليد. حاول مرة أخرى.",
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [activeId, messages, refreshConversations]);

  const removeConversation = useCallback(
    async (conversationId: number) => {
      if (sendingRef.current) return;
      try {
        await deleteConversation(conversationId);
        if (activeId === conversationId) {
          newChat();
        }
        await refreshConversations();
      } catch (error) {
        setNotice(
          error instanceof Error
            ? error.message
            : "تعذّر حذف المحادثة.",
        );
      }
    },
    [activeId, newChat, refreshConversations],
  );

  const clearHistory = useCallback(async () => {
    if (sendingRef.current) return;
    try {
      await clearAiHistory();
      newChat();
      setConversations([]);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "تعذّر مسح سجل المحادثات.",
      );
    }
  }, [newChat]);

  return {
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
  };
}
