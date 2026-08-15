import * as React from "react";

// 🏠 墨渡小筑：气泡模式（normal=正常整段 / split=分段小气泡）
export type BubbleMode = "normal" | "split";

export const BUBBLE_MODE_STORAGE_KEY = "modu-xiaozhu-bubble-mode";

export function getBubbleMode(): BubbleMode {
  if (typeof window === "undefined") return "normal";
  return localStorage.getItem(BUBBLE_MODE_STORAGE_KEY) === "split" ? "split" : "normal";
}

export function setBubbleMode(mode: BubbleMode): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(BUBBLE_MODE_STORAGE_KEY, mode);
  window.dispatchEvent(new CustomEvent("bubble-mode-changed", { detail: mode }));
}

// 🏠 墨渡小筑：订阅气泡模式变化（跨组件实时生效）
export function useBubbleMode(): BubbleMode {
  const [mode, setMode] = React.useState<BubbleMode>(() => getBubbleMode());

  React.useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<BubbleMode>).detail;
      setMode(detail ?? getBubbleMode());
    };
    window.addEventListener("bubble-mode-changed", onChange);
    return () => window.removeEventListener("bubble-mode-changed", onChange);
  }, []);

  return mode;
}
