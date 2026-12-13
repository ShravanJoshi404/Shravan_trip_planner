"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { TripForm } from "@/components/trip-form";
import { useTrip } from "@/components/trip-provider";
import type { TripRequest } from "@/lib/trip-request";
import type { Coverage } from "@/components/planning-coverage";

export function TripPlanner({ coverage }: { coverage: Coverage }) {
  const router = useRouter();
  const { generate, phase } = useTrip();
  function submit(request: TripRequest) {
    if (phase === "loading") return;
    void generate(request);
    router.push("/itinerary");
  }
  return (
    <section className="trip-panel setup-panel" aria-labelledby="trip-form-heading">
      <div className="setup-intro">
        <h2 id="trip-form-heading">Make room for a great trip.</h2>
        <p>Tell us where, when and who. We&apos;ll plan around you.</p>
        {phase === "loading" && <Link href="/itinerary" className="trip-text-button mt-2 inline-block text-xs">View trip in progress</Link>}
      </div>
      <TripForm onGenerate={submit} coverage={coverage} />
    </section>
  );
}
