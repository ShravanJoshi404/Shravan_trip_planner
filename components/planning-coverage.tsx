export type Coverage = {
  cities: string[];
  routes: { from: string; to: string; hours: { min: number; max: number } }[];
  reviewedAt: string;
};

export function PlanningCoverage({ coverage }: { coverage: Coverage }) {
  return (
    <details className="planning-coverage mt-6 rounded-2xl border border-white/10 bg-slate-950/30 p-4 text-left text-xs text-slate-400">
      <summary className="cursor-pointer font-medium text-slate-200">Current destination &amp; route coverage</summary>
      <p className="mt-4 leading-6">Start in one of these cities for a local stay, or use a listed one-way connection. More routes are being reviewed.</p>
      <p className="mt-2 leading-6 text-slate-300">{coverage.cities.join(" · ")}</p>
      <ul className="mt-4 space-y-2">
        {coverage.routes.map((route) => <li key={route.from + route.to}>
          {route.from} → {route.to} · about {route.hours.min}–{route.hours.max} hours by road
        </li>)}
      </ul>
      <p className="mt-4 leading-6">Journey ranges include planning buffers, not live traffic. Seasonal notes describe broad patterns, not forecasts. Confirm conditions before travel.</p>
      <a href="/planning-notes.txt" target="_blank" rel="noopener noreferrer" className="trip-text-button mt-3 inline-block">Planning sources &amp; assumptions</a>
    </details>
  );
}