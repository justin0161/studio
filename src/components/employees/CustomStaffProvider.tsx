"use client";

import { createContext, useContext } from "react";
import type { CustomEmployee } from "@/lib/employees/custom";

const Ctx = createContext<CustomEmployee[]>([]);

/** The employees this workspace made, for the menus. */
export function CustomStaffProvider({ staff, children }: { staff: CustomEmployee[]; children: React.ReactNode }) {
  return <Ctx.Provider value={staff}>{children}</Ctx.Provider>;
}
export const useCustomStaff = () => useContext(Ctx);
