import { Suspense } from "react";
import { IncidentForm } from "@/features/incidents/Incidents";

export default function Page() {
  return (
    <Suspense>
      <IncidentForm />
    </Suspense>
  );
}
