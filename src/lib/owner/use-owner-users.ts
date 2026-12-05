"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerUsers, type OwnerUser } from "./users";

export type OwnerUsersStatus = "loading" | "ready" | "error";

export function useOwnerUsers() {
  const [status, setStatus] = useState<OwnerUsersStatus>("loading");
  const [users, setUsers] = useState<OwnerUser[]>([]);

  useEffect(() => {
    let active = true;

    void fetchOwnerUsers()
      .then((data) => {
        if (!active) return;
        setUsers(data);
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
      const data = await fetchOwnerUsers();
      setUsers(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, users, refresh };
}
