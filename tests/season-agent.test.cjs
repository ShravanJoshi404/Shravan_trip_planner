require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { request } = require("./fixtures.cjs");
const { prepareTrip } = require("../lib/travel-reference.ts");
const { runSeasonAgent, validateSeasonAdvice, SeasonAdvice } = require("../lib/agents/season.ts");

const trip = { ...request, regionOrCities: "Kochi", startingCity: "Kochi", startDate: "2027-12-31", endDate: "2028-01-01", days: 2 };
const context = prepareTrip(trip).context;
const output = () => ({ entries: context.seasons.map(({ day, city, date, season, notes }) => ({ day, city, date, season, considerations: [notes[0]] })) });

test("season agent validates dates across year boundaries and keeps forecasts separate", async () => {
  let calls = 0;
  const result = await runSeasonAgent(trip, context, new AbortController().signal, {
    now: new Date("2027-12-31T06:00:00Z"), model: async () => output(),
    forecast: async ({ city, startDate, endDate }) => {
      calls++; assert.equal(city, "Kochi"); assert.equal(startDate, "2027-12-31"); assert.equal(endDate, "2028-01-01");
      return { daily: { time: [startDate, endDate], temperature_2m_max: [30, null], precipitation_probability_max: [10, 20] }, fetchedAt: "2027-12-31T06:00:00.000Z" };
    },
  });
  assert.equal(SeasonAdvice.safeParse(result).success, true); assert.equal(calls, 1);
  assert.deepEqual(result.entries.map(x => x.season), ["Post-monsoon", "Winter"]);
  assert.deepEqual(result.forecasts.map(x => x.status), ["available", "partial"]);
  assert.equal(result.forecasts[0].maxTemperatureC, 30);
});

test("season agent rejects missing, duplicate, fabricated, wrong-date and wrong-city advice", () => {
  for (const change of [
    x => x.entries.pop(), x => { x.entries[1] = x.entries[0]; },
    x => { x.entries[0].considerations = ["Guaranteed sunny weather"]; },
    x => { x.entries[0].date = "2028-01-01"; }, x => { x.entries[0].city = "Paris"; },
    x => { x.entries[0].season = "Winter"; },
  ]) { const result = output(); change(result); assert.throws(() => validateSeasonAdvice(result, trip, context), e => e.code === "INVALID_SEASON_ADVICE"); }
});

test("weather errors are nonblocking and future forecasts are never requested", async () => {
  let calls = 0;
  const result = await runSeasonAgent(trip, context, new AbortController().signal, { now: new Date("2027-12-16T06:00:00Z"), model: async () => output(), forecast: async () => { calls++; throw Error("offline"); } });
  assert.equal(calls, 1); assert.deepEqual(result.forecasts.map(x => x.status), ["unavailable", "future"]);
  const future = await runSeasonAgent(trip, context, new AbortController().signal, { now: new Date("2027-01-01T06:00:00Z"), model: async () => output(), forecast: async () => { throw Error("unexpected"); } });
  assert.deepEqual(future.forecasts.map(x => x.status), ["future", "future"]);
});

test("model errors and cancellation propagate to the caller", async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(() => runSeasonAgent(trip, context, controller.signal), { name: "AbortError" });
  await assert.rejects(() => runSeasonAgent(trip, context, new AbortController().signal, { now: new Date("2027-01-01T06:00:00Z"), model: async () => { throw Error("model failed"); } }), /model failed/);
});
