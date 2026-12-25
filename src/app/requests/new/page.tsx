import { Suspense } from "react";
import { RequestForm } from "@/features/requests/RequestForm";

export default function Page() {
  return (
    <Suspense>
      <RequestForm />
    </Suspense>
  );
}
