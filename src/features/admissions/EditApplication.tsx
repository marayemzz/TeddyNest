"use client";

import { useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { useStore } from "@/lib/store";
import { ApplicationForm } from "./ApplicationForm";

export function EditApplication() {
  const id = useSearchParams().get("id") ?? "";
  const { state, hydrated } = useStore();
  const app = state.applications.find((a) => a.id === id);
  if (!hydrated) return null;
  if (!app) {
    return (
      <EmptyState
        title="الطلب غير موجود"
        actions={<ButtonLink href="/admissions/applications">العودة لطلبات الالتحاق</ButtonLink>}
      />
    );
  }
  return <ApplicationForm key={app.id} existing={app} />;
}
