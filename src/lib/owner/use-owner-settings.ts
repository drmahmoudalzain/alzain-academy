"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAcademicPolicies,
  fetchAiStatus,
  fetchOwnerSettings,
  type AcademicPolicy,
  type OwnerSetting,
} from "./settings";

export type OwnerSettingsStatus = "loading" | "ready" | "error";

export function useOwnerSettings() {
  const [status, setStatus] = useState<OwnerSettingsStatus>("loading");
  const [settings, setSettings] = useState<OwnerSetting[]>([]);
  const [academicPolicies, setAcademicPolicies] = useState<AcademicPolicy[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    let active = true;

    void Promise.all([
      fetchOwnerSettings(),
      fetchAcademicPolicies(),
      fetchAiStatus(),
    ])
      .then(([data, policies, enabled]) => {
        if (!active) return;
        setSettings(data);
        setAcademicPolicies(policies);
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
      const [data, policies, enabled] = await Promise.all([
        fetchOwnerSettings(),
        fetchAcademicPolicies(),
        fetchAiStatus(),
      ]);
      setSettings(data);
      setAcademicPolicies(policies);
      setAiEnabled(enabled);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, settings, academicPolicies, aiEnabled, refresh };
}
