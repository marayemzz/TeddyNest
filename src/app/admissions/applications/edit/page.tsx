import { Suspense } from "react";
import { EditApplication } from "@/features/admissions/EditApplication";

export default function Page() {
  return (
    <Suspense>
      <EditApplication />
    </Suspense>
  );
}
