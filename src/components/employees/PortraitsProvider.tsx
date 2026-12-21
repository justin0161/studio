"use client";

import { createContext, useContext } from "react";
import type { Portraits } from "@/lib/employees/portraits";

const Ctx = createContext<Portraits>({});

/** Gives every teammate avatar below it the team's photos, once they've been made. */
export function PortraitsProvider({ portraits, children }: { portraits: Portraits; children: React.ReactNode }) {
  return <Ctx.Provider value={portraits}>{children}</Ctx.Provider>;
}
export const usePortraits = () => useContext(Ctx);
