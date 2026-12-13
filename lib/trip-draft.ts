export const emptyTripDraft = () => ({
  regionOrCities: "", startDate: "", endDate: "", startingCity: "",
  travelers: { children: 0, adults: 0, elders: 0 }, mobility: "",
  budgetINR: "", budgetCurrency: "INR" as "INR" | "USD" | "EUR" | "GBP", interests: [] as string[], otherInterests: "",
});
export type TripDraft = ReturnType<typeof emptyTripDraft>;
