"use client";

import { useState } from "react";
import { useTrip } from "@/components/trip-provider";

export function TripEdit() {
  const { conversation, editingTrip, editItinerary, cancelEdit, stale, phase } = useTrip();
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [error, setError] = useState("");
  const disabled = stale || phase === "loading" || conversation.busy || editingTrip;
  function start() {
    const latest = [...conversation.messages].reverse().find((message) => message.role === "user");
    setInstruction(latest?.parts.filter((part) => part.type === "text").map((part) => part.text).join("") ?? "");
    setError(""); setOpen(true);
  }
  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = await editItinerary(instruction.trim());
    if (problem) setError(problem); else setOpen(false);
  }
  return <section className="trip-panel trip-edit mb-5" aria-labelledby="edit-trip-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 id="edit-trip-heading" className="font-semibold text-amber-100">Make a change</h2>
        <p className="chat-help">Adjust this itinerary using your request and chat suggestions.</p></div>
      {!open && <button type="button" className="trip-secondary" disabled={disabled} onClick={start}>Edit trip</button>}
    </div>
    {open && <form onSubmit={(event) => void submit(event)} className="mt-4">
      <label htmlFor="edit-trip-instruction" className="block text-sm font-semibold">What would you like to change?</label>
      <textarea id="edit-trip-instruction" className="trip-input mt-2" rows={3} maxLength={2000} value={instruction} disabled={editingTrip} onChange={(event) => setInstruction(event.target.value)} />
      <p className="chat-help">Keep the same trip dates, destinations, group and maximum budget. For those details, use Back to form.</p>
      {error && <p role="alert" className="chat-notice">{error}</p>}
      {editingTrip && <p role="status" className="chat-notice">Updating your itinerary and checking your route and budget...</p>}
      <div className="chat-actions">
        {editingTrip ? <button type="button" className="trip-secondary" onClick={() => { cancelEdit(); setOpen(false); }}>Cancel edit</button> : <>
          <button type="submit" className="trip-primary" disabled={disabled || !instruction.trim()}>Apply changes</button>
          <button type="button" className="trip-text-button" onClick={() => setOpen(false)}>Close</button>
        </>}
      </div>
    </form>}
  </section>;
}
