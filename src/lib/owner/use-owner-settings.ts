"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerSettings, type OwnerSetting } from "./settings";

export type OwnerSettingsStatus = "loading" | "ready" | "error";

export function useOwnerSettings() {
  const [status, setStatus] = useState<OwnerSettingsStatus>("loading");
  const [settings, setSettings] = useState<OwnerSetting[]>([]);

  useEffect(() => {
    let active = true;

    void fetchOwnerSettings()
      .then((data) => {
        if (!active) return;
        setSettings(data);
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
      const data = await fetchOwnerSettings();
      setSettings(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, settings, refresh };
}
