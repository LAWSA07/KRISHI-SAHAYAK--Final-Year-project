import { useState, useEffect } from "react";
import { health } from "../api/client";

export function useBackendHealth(): { connected: boolean; checking: boolean } {
  const [connected, setConnected] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    health()
      .then((res) => {
        if (!cancelled) {
          setConnected(res?.status === "ok");
        }
      })
      .catch(() => {
        if (!cancelled) setConnected(false);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { connected, checking };
}
