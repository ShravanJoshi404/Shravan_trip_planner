export const emptyTripDraft = () => ({
  regionOrCities: "", month: "", days: "", startingCity: "",
  travelers: { children: 0, adults: 0, elders: 0 }, mobility: "",
  budgetINR: "", interests: [] as string[], otherInterests: "",
});
export type TripDraft = ReturnType<typeof emptyTripDraft>;
