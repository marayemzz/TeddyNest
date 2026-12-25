"use client";

import { t } from "@/lib/i18n";
import { EmptyState } from "@/components/ds/EmptyState";

export default function Page() {
  return (
    <EmptyState
      title={t("الأنشطة والجداول")}
      description={t("الجداول اليومية للفصول والأنشطة والنماذج المطبوعة. تصميم هذه الصفحة هو الخطوة التالية في Figma.")}
    />
  );
}
