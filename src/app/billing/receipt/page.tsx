import { Suspense } from "react";
import { ReceiptView } from "@/features/billing/InvoiceView";

export default function Page() {
  return (
    <Suspense>
      <ReceiptView />
    </Suspense>
  );
}
