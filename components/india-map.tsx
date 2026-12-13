"use client";

import { useState } from "react";
import type { IndiaRegion } from "@/lib/india-map";

const VIEW = { x: -150, y: -20, width: 1320, height: 1190 };
const FILLS = ["#263f59", "#304c65", "#34465e", "#28495b", "#3a4f65"];

export function IndiaMap({ regions }: { regions: IndiaRegion[] }) {
  const [selectedId, setSelectedId] = useState("");
  const selected = regions.find((region) => region.id === selectedId);
  const options = [...regions].sort((a, b) => a.name.localeCompare(b.name));
  const bounds = selected?.bounds;
  const scale = bounds
    ? Math.min(1120 / (bounds[2] + Math.max(bounds[2] * 0.3, 4)), 1000 / (bounds[3] + Math.max(bounds[3] * 0.3, 4)))
    : 1;
  const centerX = bounds ? bounds[0] + bounds[2] / 2 : VIEW.x + VIEW.width / 2;
  const centerY = bounds ? bounds[1] + bounds[3] / 2 : VIEW.y + VIEW.height / 2;
  const tx = VIEW.x + VIEW.width / 2 - centerX * scale;
  const ty = VIEW.y + VIEW.height / 2 - centerY * scale;

  return (
    <section
      aria-labelledby="explore-india"
      className="mt-12 text-left sm:mt-16"
      onKeyDown={(event) => {
        if (event.key === "Escape") setSelectedId("");
      }}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">
            One country. Countless journeys.
          </p>
          <h2 id="explore-india" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Where will India take you?
          </h2>
          <p id="map-instructions" className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            Choose a state or union territory to take a closer look. Your next adventure starts here.
          </p>
        </div>
        <span className="rounded-full border border-teal-200/20 bg-teal-200/5 px-3 py-1.5 text-xs text-teal-100">
          28 states · 8 union territories
        </span>
      </div>

      <div className="grid overflow-hidden rounded-3xl border border-white/15 bg-slate-950/55 shadow-2xl shadow-black/20 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 border-b border-white/10 lg:border-r lg:border-b-0">
          <div className="flex min-h-16 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
            <p className="text-sm text-slate-300">
              {selected ? <><span className="text-amber-200">{selected.name}</span> · Close-up</> : "Explore the map"}
            </p>
            <button
              type="button"
              onClick={() => setSelectedId("")}
              className="map-control shrink-0 rounded-full border border-white/20 px-3 py-2 text-xs font-medium text-white transition hover:border-amber-200/60 hover:bg-white/5"
            >
              <span aria-hidden="true">↶ </span>Back to India
            </button>
          </div>

          <div className="border-b border-white/10 px-4 py-4 lg:hidden">
            <DestinationSelect id="india-destination-mobile" options={options} value={selectedId} onChange={setSelectedId} />
          </div>
          <p id="map-scroll-hint" className="px-4 pt-4 text-xs leading-5 text-slate-400 sm:px-6 lg:hidden">
            {selected
              ? "Use the selector to switch destinations, or return to the full map."
              : "Scroll sideways to explore the labeled map, or choose a destination above."}
          </p>
          <div
            className="india-map-scroll relative overflow-x-auto overscroll-x-contain"
            role="region"
            aria-label="Scrollable India map"
            tabIndex={0}
            aria-describedby="map-instructions map-scroll-hint"

          >
            <svg
              viewBox={[VIEW.x, VIEW.y, VIEW.width, VIEW.height].join(" ")}
              className={"india-map-svg block w-full" + (selected ? " is-zoomed" : "")}
              role="group"
              aria-label="India states and union territories"
            >
              <g aria-hidden="true" fill="#64748b" fontSize="17" letterSpacing="4">
                {!selected && <>
                  <text x="48" y="745" transform="rotate(-18 48 745)" opacity=".55">ARABIAN SEA</text>
                  <text x="605" y="855" transform="rotate(12 605 855)" opacity=".55">BAY OF BENGAL</text>
                </>}
                <path d="M1050 70V140M1038 88L1050 70L1062 88" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <text x="1050" y="55" textAnchor="middle" letterSpacing="0">N</text>
              </g>
              <g
                className="india-map-camera"
                style={{ transform: "matrix(" + [scale, 0, 0, scale, tx, ty].join(",") + ")" }}
              >
                {!selected && (
                  <g aria-hidden="true" fill="none" stroke="#64748b" strokeDasharray="5 6" strokeWidth="1.2">
                    <rect x="-105" y="915" width="190" height="220" rx="14" />
                    <rect x="755" y="790" width="185" height="365" rx="14" />
                  </g>
                )}
                {regions.map((region, index) => {
                  const active = selectedId === region.id;
                  return (
                    <g
                      key={region.id}
                      className={"india-map-region" + (active ? " is-selected" : "")}
                      role="button"
                      tabIndex={!selected || active ? 0 : -1}
                      aria-label={"Explore " + region.name}
                      aria-pressed={active}
                      onClick={() => setSelectedId(region.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedId(region.id);
                        }
                      }}
                      style={{ opacity: selected && !active ? 0.25 : 1 }}
                    >
                      <title>{region.name}</title>
                      <path
                        className="india-map-shape"
                        d={region.path}
                        fill={active ? "#fcd34d" : FILLS[index % FILLS.length]}
                        stroke={active ? "#fff0ac" : "#a0b6c5"}
                        strokeWidth={active ? 2.3 : 1.2}
                        vectorEffect="non-scaling-stroke"
                        fillRule="evenodd"
                      />
                    </g>
                  );
                })}
                {!selected && regions.map((region) => (
                  <g
                    key={region.id}
                    className="india-map-label"
                    onClick={() => setSelectedId(region.id)}
                    aria-hidden="true"
                  >
                    {region.label.anchor && (
                      <>
                        <path
                          d={"M" + region.label.anchor.join(",") + " L" + region.label.x + "," + region.label.y}
                          fill="none"
                          stroke="#9fb7c9"
                          strokeWidth="1.1"
                          vectorEffect="non-scaling-stroke"
                          opacity=".8"
                        />
                        <circle cx={region.label.anchor[0]} cy={region.label.anchor[1]} r="2.6" fill="#d5e4ec" />
                      </>
                    )}
                    <text
                      x={region.label.x}
                      y={region.label.y - (region.label.lines.length - 1) * 10}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="india-map-name"
                    >
                      {region.label.lines.map((line, index) => (
                        <tspan key={line} x={region.label.x} dy={index ? 20 : 0}>{line}</tspan>
                      ))}
                    </text>
                  </g>
                ))}

              </g>
            </svg>
            {selected && (
              <p aria-hidden="true" className="pointer-events-none absolute inset-x-4 bottom-5 text-center">
                <span className="inline-block max-w-full rounded-full border border-amber-200/30 bg-slate-950/90 px-4 py-2 text-sm font-semibold text-amber-100">
                  {selected.name}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-slate-400 sm:px-6">
            <span>{selected ? "Selected region highlighted in gold." : "Island groups shown in framed insets."}</span>
            <a
              href="/map-attribution.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="map-control rounded underline decoration-slate-600 underline-offset-4 hover:text-white"
            >
              Map source &amp; attribution
            </a>
          </div>
        </div>

        <aside className="flex flex-col p-6 sm:p-8 lg:p-6" aria-label="Choose a trip destination">
          <div className="hidden lg:block">
            <DestinationSelect id="india-destination" options={options} value={selectedId} onChange={setSelectedId} />
          </div>

          <div className="lg:mt-8 flex-1" aria-live="polite" aria-atomic="true">
            <div aria-hidden="true" className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/20 bg-amber-200/10 text-3xl text-amber-200">✦</div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-200">
              {selected ? (selected.kind === "state" ? "State selected" : "Union territory selected") : "A place to begin"}
            </p>
            <h3 className="mt-3 text-2xl leading-tight font-semibold">
              {selected ? "Plan a trip to " + selected.name : "Find your corner of India."}
            </h3>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              {selected
                ? "Your destination is selected. This is where you'll soon be able to turn it into a journey."
                : "From mountain escapes to coastal getaways, start by choosing a place on the map."}
            </p>
            <div className="mt-6 rounded-2xl border border-dashed border-amber-200/25 bg-amber-200/5 p-4">
              <p className="text-sm font-medium text-amber-100">Trip planning is coming soon</p>
              <p className="mt-2 text-xs leading-6 text-slate-400">
                {selected ? "Itineraries, dates, and travel preferences will follow here." : "Choose a state to preview your future planning space."}
              </p>
            </div>
          </div>

          <p className="mt-8 border-t border-white/10 pt-5 text-xs leading-6 text-slate-400">
            Tip: use Tab and Enter to select a region. Press Escape or use Back to India to reset.
          </p>
        </aside>
      </div>
    </section>
  );
}
function DestinationSelect({
  id, options, value, onChange,
}: {
  id: string;
  options: IndiaRegion[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-slate-300">
        State or union territory
      </label>
      <select
        id={id}
        className="map-control mt-3 w-full rounded-xl border border-white/20 bg-slate-900 px-3 py-3 text-sm text-white"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Choose a destination</option>
        {options.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
      </select>
    </>
  );
}