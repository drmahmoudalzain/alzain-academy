"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAiStatus,
  fetchOwnerSettings,
  type OwnerSetting,
} from "./settings";

export type OwnerSettingsStatus = "loading" | "ready" | "error";

export function useOwnerSettings() {
  const [status, setStatus] = useState<OwnerSettingsStatus>("loading");
  const [settings, setSettings] = useState<OwnerSetting[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    let active = true;

    void Promise.all([fetchOwnerSettings(), fetchAiStatus()])
      .then(([data, enabled]) => {
        if (!active) return;
        setSettings(data);
        setAiEnabled(enabled);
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
      const [data, enabled] = await Promise.all([
        fetchOwnerSettings(),
        fetchAiStatus(),
      ]);
      setSettings(data);
      setAiEnabled(enabled);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, settings, aiEnabled, refresh };
}
