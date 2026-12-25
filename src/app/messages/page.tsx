import { Suspense } from "react";
import { Conversations } from "@/features/messages/Messages";

export default function Page() {
  return (
    <Suspense>
      <Conversations />
    </Suspense>
  );
}
