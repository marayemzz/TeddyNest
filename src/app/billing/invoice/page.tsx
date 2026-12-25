import { Suspense } from "react";
import { InvoiceView } from "@/features/billing/InvoiceView";

export default function Page() {
  return (
    <Suspense>
      <InvoiceView />
    </Suspense>
  );
}
