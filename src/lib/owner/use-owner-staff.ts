"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchOwnerStaff,
  type OwnerStaffMember,
} from "./staff";

export type OwnerStaffStatus = "loading" | "ready" | "error";

export function useOwnerStaff() {
  const [status, setStatus] = useState<OwnerStaffStatus>("loading");
  const [staff, setStaff] = useState<OwnerStaffMember[]>([]);

  useEffect(() => {
    let active = true;

    void fetchOwnerStaff()
      .then((data) => {
        if (!active) return;
        setStaff(data.staff);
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
      const data = await fetchOwnerStaff();
      setStaff(data.staff);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, staff, refresh };
}
