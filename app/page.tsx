import { planningCoverage } from "@/lib/travel-reference";
import { TripPlanner } from "@/components/trip-planner";

export default function Home() {
  return (
    <main className="setup-page">
      <header className="planner-header">
        <div>
          <p className="trip-eyebrow">Your next Indian escape</p>
          <h1>India Trip Planner</h1>
        </div>
        <span className="planner-stage">01 / Your trip</span>
      </header>
      <TripPlanner coverage={planningCoverage} />
    </main>
  );
}
