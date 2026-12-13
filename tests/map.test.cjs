require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { request, itinerary, day } = require("./fixtures.cjs");
const { POST } = require("../app/api/map/route.ts");
const send = body => POST(new Request("http://localhost/api/map", { method: "POST", body: JSON.stringify(body) }));
test("map route validates trip, requires separate key, and safely builds Google embeds", async () => {
 const previous = process.env.GOOGLE_MAPS_DEMO_API_KEY, gemini = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
 try {
  delete process.env.GOOGLE_MAPS_DEMO_API_KEY;
  assert.equal((await send({ tripRequest: request, itinerary: itinerary() })).status, 503);
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-only-gemini";
  process.env.GOOGLE_MAPS_DEMO_API_KEY = "test-only-gemini";
  assert.equal((await send({ tripRequest: request, itinerary: itinerary() })).status, 503);
  process.env.GOOGLE_MAPS_DEMO_API_KEY = "test-only-map";
  const response = await send({ tripRequest: request, itinerary: itinerary() });
  assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "no-store");
  const data = await response.json(); assert.equal(data.entries.length, 2);
  const first = new URL(data.entries[0].url); assert.equal(first.hostname, "www.google.com"); assert.equal(first.pathname, "/maps/embed/v1/place"); assert.equal(first.searchParams.get("q"), "Kochi, India");
  const bad = itinerary(); bad.days[0].city = "Paris"; assert.equal((await send({ tripRequest: request, itinerary: bad })).status, 400);
  const roadTrip = { ...request, regionOrCities: "Bengaluru, Mysuru", startingCity: "Bengaluru" };
  const roadPlan = { ...itinerary(), days: [day(1,"Bengaluru"), day(2,"Mysuru",{mode:"road",from:"Bengaluru",to:"Mysuru",hours:4})] };
  const road = await send({ tripRequest: roadTrip, itinerary: roadPlan }); assert.equal(road.status, 200);
  const item = (await road.json()).entries[1]; const url = new URL(item.url); assert.equal(url.pathname,"/maps/embed/v1/directions"); assert.equal(url.searchParams.get("mode"),"driving");
 } finally { if (previous === undefined) delete process.env.GOOGLE_MAPS_DEMO_API_KEY; else process.env.GOOGLE_MAPS_DEMO_API_KEY=previous; if (gemini === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY; else process.env.GOOGLE_GENERATIVE_AI_API_KEY=gemini; }
});
