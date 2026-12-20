import { ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title="الصفحة غير موجودة"
      description="تأكد من الرابط أو ارجع إلى لوحة التحكم."
      actions={<ButtonLink href="/">لوحة التحكم</ButtonLink>}
    />
  );
}
