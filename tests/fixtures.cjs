// Synthetic test values only. Never imported by application components.
const request = {
  regionOrCities: "Kochi", startDate: "2027-12-01", endDate: "2027-12-02", days: 2, startingCity: "Kochi",
  travelers: { children: 0, adults: 1, elders: 0 }, mobility: "none", budgetINR: 20000,
  interests: ["Food"], otherInterests: "",
};
function day(number, city = "Kochi", travel) {
  return {
    day: number, city, theme: "An easy local day",
    morning: "Settle in, then enjoy one local activity.",
    afternoon: "Take a relaxed lunch and leave time to rest.",
    evening: "Enjoy a quiet meal near your accommodation.",
    travel: travel ?? { mode: "none", from: city, to: city, hours: 0 },
    estCostINR: 2000,
  };
}
function itinerary() {
  return {
    tripTitle: "A relaxed short escape", summary: "A synthetic test itinerary.",
    days: [day(1), day(2)], tips: ["These are synthetic test cost estimates."],
  };
}
module.exports = { request, day, itinerary };