"use client";

import { useEffect, useRef } from "react";
import { useTrip } from "@/components/trip-provider";
import { CHAT_MESSAGE_LIMIT, CHAT_TEXT_LIMIT } from "@/lib/chat-limits";

export function TripChat() {
  const { conversation: chat, phase, stale, editingTrip } = useTrip();
  const transcript = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const disabled = stale || phase === "loading" || editingTrip;
  const full = chat.messages.length >= CHAT_MESSAGE_LIMIT - 1;
  useEffect(() => { follow.current = true; }, [chat.id]);
  useEffect(() => {
    const area = transcript.current;
    if (area && follow.current) area.scrollTop = area.scrollHeight;
  }, [chat.messages]);
  return (
    <aside className="trip-panel trip-chat" aria-labelledby="trip-chat-heading">
      <p className="trip-eyebrow">Your travel companion</p>
      <h2 id="trip-chat-heading" className="mt-2 text-lg font-semibold text-amber-100">Ask about your trip</h2>
      <p className="chat-help">Ask about pacing, packing or the plan. Discuss changes here, then use Edit trip above the itinerary to apply them.</p>
      {disabled && <p className="chat-notice">Generate your updated trip before chatting.</p>}
      {chat.messages.length > 0 && <div ref={transcript} className="chat-transcript" role="region" aria-label="Trip conversation" tabIndex={0}
        onScroll={() => { const area = transcript.current; if (area) follow.current = area.scrollHeight - area.scrollTop - area.clientHeight < 60; }}>
        {chat.messages.map((message) => <div key={message.id} className={"chat-bubble chat-" + message.role}>
          <p className="chat-speaker">{message.role === "user" ? "You" : "Trip assistant"}</p>
          <p className="chat-text">{message.parts.filter((part) => part.type === "text").map((part) => part.text).join("") || "Preparing a reply..."}</p>
          {chat.incomplete.includes(message.id) && <p className="chat-incomplete">Incomplete reply</p>}
        </div>)}
      </div>}
      <p className="chat-status" role="status" aria-live="polite" aria-atomic="true">{chat.busy ? "Replying..." : chat.notice}</p>
      {!chat.messages.length && <div className="chat-suggestions" aria-label="Sample questions">
        <button type="button" className="chat-suggestion" disabled={disabled} onClick={() => chat.setInput("How can we keep this trip relaxed?")}>How can we keep this relaxed?</button>
        <button type="button" className="chat-suggestion" disabled={disabled} onClick={() => chat.setInput("What should we pack for this trip?")}>What should we pack?</button>
      </div>}
      <form onSubmit={(event) => { event.preventDefault(); void chat.send(); }}>
        <label htmlFor="trip-chat-question" className="block text-sm font-semibold">Your question</label>
        <textarea id="trip-chat-question" className="trip-input chat-input" rows={3} value={chat.input}
          disabled={disabled || chat.busy || chat.retryNeeded || full} aria-describedby="chat-input-help"
          onChange={(event) => chat.setInput(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
        <p id="chat-input-help" className="chat-help">{chat.input.length}/{CHAT_TEXT_LIMIT} characters. Enter to send; Shift+Enter for a new line.</p>
        {full && <p className="chat-notice">Conversation limit reached. Clear it to ask more questions.</p>}
        <div className="chat-actions">
          {chat.busy ? <button type="button" className="trip-secondary" onClick={() => void chat.stop()}>Stop reply</button>
            : chat.retryNeeded ? <><button type="button" className="trip-primary" disabled={disabled} onClick={() => { void chat.retry(); }}>Retry question</button><button type="button" className="trip-text-button" onClick={chat.dismissFailure}>Ask another question</button></>
              : <button type="submit" className="trip-primary" disabled={disabled || !chat.input.trim() || chat.input.trim().length > CHAT_TEXT_LIMIT || full}>Send question</button>}
          {!chat.busy && chat.messages.length > 0 && <button type="button" className="trip-text-button" onClick={chat.resetConversation}>Clear chat</button>}
        </div>
      </form>
      <p className="chat-help mt-4">AI answers may be inaccurate. Costs are predicted estimates; confirm details before booking.</p>
    </aside>
  );
}
