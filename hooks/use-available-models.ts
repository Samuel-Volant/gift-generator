"use client";

import { useEffect, useState } from "react";
import type { Provider } from "@/types";

export function useAvailableModels() {
  const [availableModels, setAvailableModels] = useState<{ provider: Provider; model: string }[]>([]);
  const [preferredProvider, setPreferredProvider] = useState<Provider>();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/models", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data?.models) setAvailableModels(data.models); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return { availableModels, preferredProvider, setPreferredProvider };
}
