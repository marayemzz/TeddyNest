import { Suspense } from "react";
import { ChildProfile } from "@/features/children/ChildProfile";

export default function Page() {
  return (
    <Suspense>
      <ChildProfile />
    </Suspense>
  );
}
