require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { request, day, itinerary } = require("./fixtures.cjs");
const { TripRequest, parseBudget, travelerCount } = require("../lib/trip-request.ts");
const { Itinerary, checkItineraryRequest, totalCost } = require("../lib/itinerary.ts");
const { prepareTrip, planningCoverage, resolveCity, seasonFor } = require("../lib/travel-reference.ts");
const { validateGeneratedPlan } = require("../lib/plan-itinerary.ts");
const planner = require("../lib/plan-itinerary.ts");
const { providerProblem } = require("../lib/planning-error.ts");
const { POST } = require("../app/api/itinerary/route.ts");

test("request bounds enforce integer age-band counts, 1–15 total travellers and optional group mobility", () => {
  for (const count of [1, 15]) {
    assert.equal(TripRequest.safeParse({ ...request, days: Math.min(count, 4), endDate: "2027-12-0" + Math.min(count, 4), travelers: { children: 0, adults: count, elders: 0 } }).success, true);
  }
  const mixed = { children: 1, adults: 2, elders: 1 };
  assert.equal(TripRequest.safeParse({ ...request, travelers: mixed, mobility: "Uses a wheelchair; requires step-free access" }).success, true);
  assert.equal(travelerCount(mixed), 4);
  for (const change of [{ days: 0 }, { days: 5 }, { travelers: { children: 0, adults: 0, elders: 0 } },
    { travelers: { children: 5, adults: 6, elders: 5 } },
    { travelers: { children: -1, adults: 2, elders: 0 } },
    { travelers: { children: 0.5, adults: 1, elders: 0 } },
    { travelers: { adults: 1, elders: 0 } }, { mobility: "a".repeat(501) },
    { travelers: [{ age: 40, mobility: "none" }] },
    { budgetINR: 0 }, { startDate: "2027-02-30" }, { interests: [] }, { interests: ["Other"], otherInterests: " " }]) {
    assert.equal(TripRequest.safeParse({ ...request, ...change }).success, false);
  }
  assert.equal(prepareTrip({ ...request, mobility: "Needs frequent seated breaks" }).context.travelCeiling, 6);
  assert.equal(prepareTrip({ ...request, mobility: "Uses a wheelchair; requires step-free access" }).context.travelCeiling, 6);
  assert.equal(prepareTrip(request).context.travelCeiling, 8);
  for (const mobility of ["", "   ", undefined]) {
    const parsed = TripRequest.parse({ ...request, mobility });
    assert.equal(parsed.mobility, "");
    assert.equal(prepareTrip(parsed).context.travelCeiling, 8);
  }
  const withoutMobility = { ...request };
  delete withoutMobility.mobility;
  assert.equal(TripRequest.parse(withoutMobility).mobility, "");
});

test("INR input accepts Indian/international grouping and rejects malformed or fractional budgets", () => {
  for (const value of ["1,50,000", "150,000", "₹ 150000"]) assert.equal(parseBudget(value), 150000);
  for (const value of ["", "1,5,000", "-100", "1.50", "100abc"]) assert.ok(Number.isNaN(parseBudget(value)));
});

test("Itinerary rejects missing fields, invalid single cost estimates, extra fields and non-finite hours", () => {
  assert.equal(Itinerary.safeParse(itinerary()).success, true);
  for (const mutate of [
    (plan) => delete plan.days[0].morning,
    (plan) => { plan.days[0].estCostINR = { min: 1000, max: 3000 }; },
    (plan) => { plan.days[0].estCostINR = -1; },
    (plan) => { plan.days[0].estCostINR = 10.5; },
    (plan) => { plan.days[0].travel.hours = Infinity; },
    (plan) => { plan.bookingLink = "not part of contract"; },
  ]) {
    const plan = itinerary(); mutate(plan);
    assert.equal(Itinerary.safeParse(plan).success, false);
  }
});

test("request-aware validation rejects day count, numbering and broken journey continuity", () => {
  assert.equal(checkItineraryRequest(itinerary(), request), null);
  assert.ok(checkItineraryRequest(itinerary(), { ...request, days: 1 }));
  const wrongOrder = itinerary(); wrongOrder.days[1].day = 4;
  assert.ok(checkItineraryRequest(wrongOrder, request));
  const broken = itinerary(); broken.days[1].travel.from = "Delhi";
  assert.ok(checkItineraryRequest(broken, request));
  const falseStay = itinerary(); falseStay.days[1].travel.hours = 2;
  assert.ok(checkItineraryRequest(falseStay, request));
});

test("all covered cities have 12 seasonal entries and support 1–4 day local stays", () => {
  assert.ok(planningCoverage.cities.length > 10);
  for (const name of planningCoverage.cities) {
    const city = resolveCity(name);
    for (let month = 1; month <= 12; month++) assert.ok(seasonFor(city.id, month).notes.length);
    for (let days = 1; days <= 4; days++) assert.equal(prepareTrip({
      ...request, regionOrCities: name, startingCity: name, days,
    }).ok, true);
  }
  assert.ok(seasonFor("delhi", 12).notes.some((note) => note.includes("fog")));
  assert.ok(seasonFor("chennai", 11).notes.some((note) => note.includes("October")));
});

test("preflight resolves aliases but never invents cities or reverse/cross-country routes", () => {
  assert.equal(prepareTrip({ ...request, startingCity: "Cochin" }).ok, true);
  assert.equal(prepareTrip({ ...request, regionOrCities: "Atlantis" }).ok, false);
  assert.equal(prepareTrip({ ...request, regionOrCities: "Mumbai", startingCity: "Delhi" }).ok, false);
  assert.equal(prepareTrip({ ...request, regionOrCities: "Mumbai", startingCity: "Pune" }).ok, false);
  assert.equal(prepareTrip({ ...request, regionOrCities: "Mumbai, Pune", startingCity: "Mumbai" }).ok, true);
  assert.equal(prepareTrip({ ...request, regionOrCities: "Kochi and Munnar", days: 1 }).ok, false);
});

test("India-only place checks reject foreign and mixed destinations while retaining covered Indian aliases", () => {
  const { placeErrors } = require("../lib/india-places.ts");
  for (const destination of ["Paris", "Dubai", "Kochi, London", "Kochi and Singapore", "Kochi; Bangkok"]) {
    assert.match(placeErrors(destination, "Kochi").regionOrCities, /India/);
  }
  assert.match(placeErrors("Kochi", "London").startingCity, /India/);
  assert.deepEqual(placeErrors("Kerala", "Cochin"), {});
  assert.deepEqual(placeErrors("Bengaluru, Mysuru", "Bangalore"), {});
  assert.match(placeErrors("An unreviewed Indian village", "Kochi").regionOrCities, /not be covered yet/);
});

test("grounding accepts exact conservative transfer hours and rejects changed times or missing destinations", () => {
  const trip = { ...request, regionOrCities: "Kochi, Munnar" };
  const prepared = prepareTrip(trip);
  assert.equal(prepared.ok, true);
  const plan = itinerary();
  plan.days[1] = day(2, "Munnar", { mode: "road", from: "Kochi", to: "Munnar", hours: 6 });
  const valid = validateGeneratedPlan(plan, trip, prepared.context);
  assert.equal(totalCost(valid), 4000);
  const shorter = structuredClone(plan); shorter.days[1].travel.hours = 4.5;
  assert.throws(() => validateGeneratedPlan(shorter, trip, prepared.context), (e) => e.code === "UNGROUNDED_ROUTE");
  assert.throws(() => validateGeneratedPlan(itinerary(), trip, prepared.context), (e) => e.code === "MISSING_DESTINATION");
});

test("the maximum budget is enforced without clamping costs, including the exact boundary", () => {
  const context = prepareTrip(request).context;
  for (const budgetINR of [1000, 3999]) {
    assert.throws(() => validateGeneratedPlan(itinerary(), { ...request, budgetINR }, context),
      (e) => e.code === "BUDGET_TOO_LOW" && Boolean(e.fieldErrors.budgetINR));
    assert.ok(checkItineraryRequest(itinerary(), { ...request, budgetINR }));
  }
  const plan = validateGeneratedPlan(itinerary(), { ...request, budgetINR: 4000 }, context);
  assert.equal(totalCost(plan), 4000);
  assert.deepEqual(plan.days.map((day) => day.estCostINR), [2000, 2000]);
  assert.equal(checkItineraryRequest(plan, { ...request, budgetINR: 4000 }), null);
});

test("provider errors map to safe quota/timeout/service errors without raw details", () => {
  for (const [input, expected] of [[{ statusCode: 429 }, 429],
    [new DOMException("test-only private detail", "TimeoutError"), 504],
    [{ statusCode: 403, body: "test-only private detail" }, 503],
    [new Error("test-only private detail"), 502]]) {
    const result = providerProblem(input);
    assert.equal(result.status, expected);
    assert.equal(result.message.includes("test-only private detail"), false);
  }
});

test("API rejects malformed/incomplete/unsupported requests before any model call", async () => {
  const previous = planner.callPlanner;
  let calls = 0;
  planner.callPlanner = async () => { calls++; throw new Error("Model must not run"); };
  try {
    for (const [body, expected] of [["{", 400], ["{}", 400],
      [JSON.stringify({ ...request, regionOrCities: "Atlantis" }), 422],
      [JSON.stringify({ ...request, regionOrCities: "Paris" }), 422],
      [JSON.stringify({ ...request, regionOrCities: "Kochi, London" }), 422],
      [JSON.stringify({ ...request, startingCity: "New York" }), 422],
      [JSON.stringify({ ...request, travelers: { children: 1, adults: 15, elders: 0 } }), 400]]) {
      const response = await POST(new Request("http://localhost/api/itinerary", { method: "POST", body }));
      assert.equal(response.status, expected);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      const error = (await response.json()).error;
      assert.ok(error.message);
      if (expected === 422) assert.match(error.message, /India/);
    }
    assert.equal(calls, 0);
  } finally { planner.callPlanner = previous; }
});

test("API success, missing key, provider quota and timeout use the agreed envelopes", async () => {
  const previous = planner.callPlanner;
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const incoming = () => new Request("http://localhost/api/itinerary", { method: "POST", body: JSON.stringify(request) });
  try {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = "";
    assert.equal((await POST(incoming())).status, 503);
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-only-not-a-real-key";
    planner.callPlanner = async () => itinerary();
    const response = await POST(incoming());
    assert.equal(response.status, 200);
    assert.equal(Itinerary.safeParse((await response.json()).itinerary).success, true);
    planner.callPlanner = async (trip, context) => validateGeneratedPlan(itinerary(), trip, context);
    const overBudget = await POST(new Request("http://localhost/api/itinerary", {
      method: "POST", body: JSON.stringify({ ...request, budgetINR: 3999 }),
    }));
    assert.equal(overBudget.status, 422);
    assert.equal((await overBudget.json()).error.code, "BUDGET_TOO_LOW");
    for (const [error, status] of [[{ statusCode: 429 }, 429], [new DOMException("test", "TimeoutError"), 504]]) {
      planner.callPlanner = async () => { throw error; };
      assert.equal((await POST(incoming())).status, status);
    }
  } finally {
    planner.callPlanner = previous;
    if (key === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = key;
  }
});

test("place matching handles aliases and one unambiguous typo without guessing unknown or ambiguous destinations", () => {
  const { matchCity, matchDestination, placeErrors } = require("../lib/india-places.ts");
  assert.equal(matchCity("Banglore").value.name, "Bengaluru");
  assert.equal(matchCity("Mysroe").value.name, "Mysuru");
  assert.equal(matchDestination("Karnatka").name, "Karnataka");
  assert.equal(matchDestination("Udupi").name, "Udupi");
  assert.equal(matchDestination("Deli"), undefined);
  assert.ok(placeErrors("Bangalore, Mysore, Paris", "Bangalore").regionOrCities.includes("Paris"));
  assert.ok(placeErrors("Kochi", "London").startingCity);
  assert.deepEqual(placeErrors("Banglore, Mysroe, Udupi", "Banglore"), {});
});

test("Bangalore, Mysore and Udupi have a feasible three-day reviewed route, subject to mobility ceiling", () => {
  const trip = { ...request, regionOrCities: "Banglore, Mysroe, Udupi", startingCity: "Banglore", days: 3, mobility: "none" };
  const prepared = prepareTrip(trip);
  assert.equal(prepared.ok, true);
  assert.deepEqual(prepared.context.suggestedRoute, ["Bengaluru", "Mysuru", "Udupi"]);
  const longLeg = prepared.context.edges.find((edge) => edge.from === "mysuru" && edge.to === "udupi");
  assert.equal(longLeg.hours.max, 8);
  assert.equal(prepareTrip({ ...trip, days: 2 }).ok, false);
  assert.equal(prepareTrip({ ...trip, mobility: "Needs frequent rest stops" }).ok, false);
  assert.equal(prepareTrip({ ...trip, startingCity: "Udupi" }).ok, false);
});


test("trip dates use inclusive calendar days and reject impossible, reversed, mismatched, or overlong ranges", () => {
  const { tripDays, dateForDay, latestTripEndDate } = require("../lib/trip-request.ts");
  assert.equal(latestTripEndDate("2028-02-28"), "2028-03-02");
  assert.equal(latestTripEndDate("2027-12-30"), "2028-01-02");
  assert.equal(latestTripEndDate("9999-12-31"), "9999-12-31");
  assert.equal(latestTripEndDate(""), undefined);
  assert.equal(latestTripEndDate("2027-02-29"), undefined);
  assert.equal(tripDays("2028-02-28", "2028-03-01"), 3);
  assert.equal(dateForDay("2028-02-28", 2), "2028-02-29");
  assert.equal(tripDays("2027-12-31", "2028-01-02"), 3);
  for (const values of [
    { startDate: "2027-02-29", endDate: "2027-03-01", days: 2 },
    { startDate: "", endDate: "2027-01-01", days: 1 },
    { startDate: "2027-01-02", endDate: "2027-01-01", days: 1 },
    { startDate: "2027-01-01", endDate: "2027-01-05", days: 4 },
    { startDate: "2027-01-01", endDate: "2027-01-02", days: 3 },
  ]) assert.equal(TripRequest.safeParse({ ...request, ...values }).success, false);
  for (const values of [
    { startDate: "2027-01-01", endDate: "2027-01-01", days: 1 },
    { startDate: "2028-02-28", endDate: "2028-03-01", days: 3 },
    { startDate: "2027-12-31", endDate: "2028-01-03", days: 4 },
  ]) assert.equal(TripRequest.safeParse({ ...request, ...values }).success, true);
});

test("season reference follows each actual trip date across month and year boundaries", () => {
  const trip = { ...request, startDate: "2027-12-31", endDate: "2028-01-01", days: 2, regionOrCities: "Delhi", startingCity: "Delhi" };
  const result = prepareTrip(trip);
  assert.equal(result.ok, true);
  assert.deepEqual(result.context.seasons.map((entry) => [entry.day, entry.date]), [[1, "2027-12-31"], [2, "2028-01-01"]]);
  assert.ok(result.context.seasons.every((entry) => entry.notes.length));
});
