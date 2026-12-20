import { Suspense } from "react";
import { ApplicationReview } from "@/features/admissions/ApplicationReview";

export default function Page() {
  return (
    <Suspense>
      <ApplicationReview />
    </Suspense>
  );
}
