import { Suspense } from "react";
import { ChildForm } from "@/features/children/ChildForm";

export default function Page() {
  return (
    <Suspense>
      <ChildForm />
    </Suspense>
  );
}
