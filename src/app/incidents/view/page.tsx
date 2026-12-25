import { Suspense } from "react";
import { IncidentView } from "@/features/incidents/Incidents";

export default function Page() {
  return (
    <Suspense>
      <IncidentView />
    </Suspense>
  );
}
