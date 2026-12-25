import { Suspense } from "react";
import { StaffFormPage } from "@/features/staff/StaffForm";

export default function Page() {
  return (
    <Suspense>
      <StaffFormPage mode="edit" />
    </Suspense>
  );
}
