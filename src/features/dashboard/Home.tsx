"use client";

import { useAccess } from "@/lib/access";
import { DashboardScreen } from "./DashboardScreen";
import { ParentHome } from "./ParentHome";

/** The home page: the parent portal for guardians, the nursery dashboard for staff. */
export function Home() {
  const { session } = useAccess();
  return session.role === "parent" ? <ParentHome /> : <DashboardScreen />;
}
