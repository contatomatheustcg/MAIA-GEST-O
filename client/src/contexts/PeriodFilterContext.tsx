import { endOfDateInput, startOfDateInput, toDateInput } from "@/lib/dates";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";

export type PeriodPreset = "day" | "week" | "month" | "custom";

type PeriodFilterValue = {
  preset: PeriodPreset;
  setPreset: (preset: PeriodPreset) => void;
  customStart: string;
  customEnd: string;
  setCustomStart: (value: string) => void;
  setCustomEnd: (value: string) => void;
  range: { startAt: number; endAt: number };
};

const PeriodFilterContext = createContext<PeriodFilterValue | null>(null);

function getRange(preset: PeriodPreset, customStart: string, customEnd: string) {
  const now = new Date();
  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { startAt: start.getTime(), endAt: end.getTime() };
  }
  if (preset === "custom") {
    const startAt = customStart ? startOfDateInput(customStart) : now.getTime();
    const endAt = customEnd ? endOfDateInput(customEnd) : now.getTime();
    return { startAt: Math.min(startAt, endAt), endAt: Math.max(startAt, endAt) };
  }
  const days = preset === "day" ? 1 : 7;
  const start = new Date(now);
  start.setDate(now.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  now.setHours(23, 59, 59, 999);
  return { startAt: start.getTime(), endAt: now.getTime() };
}

export function PeriodFilterProvider({ children }: { children: ReactNode }) {
  const [preset, setPreset] = useState<PeriodPreset>("month");
  const [customStart, setCustomStart] = useState(() => toDateInput(Date.now() - 6 * 86_400_000));
  const [customEnd, setCustomEnd] = useState(() => toDateInput(Date.now()));
  const range = useMemo(() => getRange(preset, customStart, customEnd), [preset, customStart, customEnd]);
  const value = useMemo(() => ({ preset, setPreset, customStart, customEnd, setCustomStart, setCustomEnd, range }), [preset, customStart, customEnd, range]);
  return <PeriodFilterContext.Provider value={value}>{children}</PeriodFilterContext.Provider>;
}

export function usePeriodFilter() {
  const context = useContext(PeriodFilterContext);
  if (!context) throw new Error("usePeriodFilter deve ser usado dentro de PeriodFilterProvider.");
  return context;
}
