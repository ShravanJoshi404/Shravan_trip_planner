require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { geocodeCity } = require("../lib/geocode-city.ts");
const { travelTime } = require("../lib/travel-time.ts");

test("geocoder requests one India result and includes the validated state", async () => {
  const old = global.fetch;
  try {
    global.fetch = async (url) => {
      const query = new URL(url).searchParams;
      assert.equal(query.get("count"), "1"); assert.equal(query.get("countryCode"), "IN");
      assert.equal(query.get("name"), "Kochi, Kerala");
      return Response.json({ results: [{ name: "Kochi", country_code: "IN", admin1: "Kerala", feature_code: "PPL", latitude: 9.93, longitude: 76.27 }] });
    };
    assert.deepEqual(await geocodeCity("Kochi"), { latitude: 9.93, longitude: 76.27, state: "Kerala" });
  } finally { global.fetch = old; }
});

test("travel time uses longitude-first OSRM coordinates and safe directed fallbacks", async () => {
  const old = global.fetch, previous = process.env.OSRM_BASE_URL;
  try {
    process.env.OSRM_BASE_URL = "https://osrm.example.test";
    let osrmCalls = 0;
    global.fetch = async (url) => {
      const u = new URL(url);
      if (u.hostname === "geocoding-api.open-meteo.com") {
        const city = u.searchParams.get("name").split(",")[0];
        const data = city === "Bengaluru" ? [12.97, 77.59] : [12.3, 76.65];
        return Response.json({ results: [{ name: city, country_code: "IN", admin1: "Karnataka", feature_code: "PPL", latitude: data[0], longitude: data[1] }] });
      }
      osrmCalls++;
      assert.equal(u.pathname, "/route/v1/driving/77.59,12.97;76.65,12.3");
      return Response.json({ code: "Ok", routes: [{ distance: 140000, duration: 10800 }] });
    };
    const input = { from: "Bengaluru", to: "Mysuru", mode: "road" };
    const result = await travelTime(input);
    assert.equal(result.source, "osrm"); assert.equal(result.distanceKm, 140); assert.equal(result.hours, 3); assert.equal(osrmCalls, 1);
    global.fetch = async () => { throw new Error("offline"); };
    const fallback = await travelTime(input);
    assert.equal(fallback.source, "reference"); assert.equal(fallback.hours, 4); assert.equal(fallback.distanceKm, null);
    assert.equal((await travelTime({ ...input, mode: "rail" })).status, "unavailable");
    assert.equal((await travelTime({ ...input, from: "Mysuru", to: "Bengaluru" })).status, "unavailable");
    const controller = new AbortController(); controller.abort();
    await assert.rejects(() => travelTime(input, controller.signal), { name: "AbortError" });
  } finally { global.fetch = old; if (previous === undefined) delete process.env.OSRM_BASE_URL; else process.env.OSRM_BASE_URL = previous; }
});
