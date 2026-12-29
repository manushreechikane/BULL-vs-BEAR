"use client";

import type { ReactNode } from "react";
import { ScenarioProvider } from "@/lib/client/useApi";

export function Providers({ children }: { children: ReactNode }) {
  return <ScenarioProvider>{children}</ScenarioProvider>;
}
