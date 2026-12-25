"use client";

import { t } from "@/lib/i18n";
import { ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title={t("الصفحة غير موجودة")}
      description={t("تأكد من الرابط أو ارجع إلى لوحة التحكم.")}
      actions={<ButtonLink href="/">{t("لوحة التحكم")}</ButtonLink>}
    />
  );
}
