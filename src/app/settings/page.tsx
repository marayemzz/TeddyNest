"use client";

import { Button } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { resetStore, useStore } from "@/lib/store";

export default function Page() {
  const { dispatch } = useStore();
  return (
    <EmptyState
      title="الإعدادات"
      description="إعدادات الفروع والفصول والسعة والمستخدمين. تصميم هذه الصفحة هو الخطوة التالية في Figma."
      actions={
        <Button variant="secondary" onClick={() => resetStore(dispatch)}>
          استعادة البيانات التجريبية
        </Button>
      }
    />
  );
}
