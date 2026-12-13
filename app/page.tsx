import { planningCoverage } from "@/lib/travel-reference";
import { TripPlanner } from "@/components/trip-planner";
import Image from "next/image";

type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone.
const changelog: ChangelogEntry[] = [
  {
    milestone: "MVP",
    title: "Your short trip, thoughtfully planned",
    changes: [
      "A trip form for 1–4 days and 1–15 travellers",
      "Daily plans within your maximum group budget, with room to rest",
      "Seasonal guidance and reviewed journey estimates",
      "The Taj Mahal with a readable scenic background",
    ],
  },
  {
    milestone: "M0",
    title: "Placeholder app live",
    changes: [
      "Next.js, TypeScript and Tailwind starter, deployed on Vercel",
      "Gemini API key kept on the server, checked by /api/health",
      "Model ID set in one place: lib/model.ts",
      "Shared project rules for AI coding assistants",
      "Night-sky landing page with rangoli-inspired art",
    ],
  },
];

export default function Home() {
  return (
    <main className="bg-scenic relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16 sm:px-6 sm:py-20 text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <Image src="/images/taj-mahal.webp" alt="" fill sizes="100vw" preload
          className="object-cover object-top" />
        <div className="scenic-shade absolute inset-0" />
      </div>

      <div className="relative w-full max-w-3xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-300">
          AI Developers Workshop
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          India Trip Planner
        </h1>
        <p className="mt-4 text-lg text-white/75">
          Short journeys across India, thoughtfully planned around you.
        </p>
        <TripPlanner coverage={planningCoverage} />


        <section aria-labelledby="changelog" className="mx-auto mt-16 max-w-3xl text-left">
          <h2
            id="changelog"
            className="text-sm font-medium uppercase tracking-widest text-white/60"
          >
            Changelog
          </h2>
          <ol className="mt-4 space-y-4">
            {changelog.map((entry) => (
              <li
                key={entry.milestone}
                className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <p className="flex items-baseline gap-3">
                  <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
                    {entry.milestone}
                  </span>
                  <span className="font-medium">{entry.title}</span>
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                  {entry.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
        <p className="mt-8 text-xs leading-6 text-white/75">
          Taj Mahal, Agra · Photo: <a href="https://commons.wikimedia.org/wiki/File:Reflection_of_the_Taj_Mahal.jpg" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Nelson C Simon</a>
          {" · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">CC BY-SA 4.0</a>
          {" · Resized, cropped and shaded."}
        </p>
      </div>
    </main>
  );
}
