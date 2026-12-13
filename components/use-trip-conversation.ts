"use client";

import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, generateId } from "ai";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { TripRequest } from "@/lib/trip-request";
import type { Itinerary } from "@/lib/itinerary";
import { CHAT_BODY_LIMIT, CHAT_MESSAGE_LIMIT, CHAT_TEXT_LIMIT } from "@/lib/chat-limits";

type Snapshot = { request: TripRequest; itinerary: Itinerary };
const SAFE_ERRORS = new Set([
  "The reply took too long. Please retry your question.",
  "Chat has reached its request limit. Please try again later.",
  "Chat is currently unavailable. Please try again later.",
  "Chat isn't configured yet. Please try again later.",
  "We couldn't finish the reply. Please retry your question.",
  "The exchange rate could not be verified. Please retry or use an INR budget.",
  "The exchange rate has changed. Return to the form to review the latest estimate.",
]);

export function useTripConversation(result: Snapshot | null, disabled: boolean) {
  const pathname = usePathname();
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState("");
  const [retryNeeded, setRetryNeeded] = useState(false);
  const [incomplete, setIncomplete] = useState<string[]>([]);
  const currentId = useRef("");
  const lastQuestion = useRef("");
  const sending = useRef(false);

  function makeChat() {
    const id = generateId();
    return new Chat({
      id,
      transport: new DefaultChatTransport({
        api: "/api/chat",
        fetch: async (url, init) => {
          try { return await fetch(url, init); }
          catch (error) {
            // Keep the question available when the fetch is cancelled before headers.
            if (init?.signal?.aborted && currentId.current === id) {
              setNotice("Reply stopped. Your question is saved for retry.");
              setRetryNeeded(true);
              setInput((value) => value || lastQuestion.current);
            }
            throw error;
          }
        },
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            ...body,
            // SDK adds step-start parts internally; our API accepts text only.
            messages: messages.map((message) => ({
              id: message.id, role: message.role,
              parts: message.parts.filter((part) => part.type === "text").map((part) => ({ type: "text", text: part.text })),
            })).filter((message) => message.parts.some((part) => part.text.trim())),
          },
        }),
      }),
      onError: (error) => {
        if (currentId.current !== id) return;
        let message = error.message;
        try { message = JSON.parse(message).error?.message ?? message; } catch { /* Streaming errors are already plain text. */ }
        setNotice(SAFE_ERRORS.has(message) ? message : "We couldn't finish the reply. Please retry your question.");
        setRetryNeeded(true);
        setInput((value) => value || lastQuestion.current);
      },
      onFinish: ({ message, isAbort, isDisconnect, isError }) => {
        if (currentId.current !== id) return;
        sending.current = false;
        if (isAbort || isDisconnect || isError) {
          if (message.role === "assistant") setIncomplete((ids) => [...ids, message.id]);
          setRetryNeeded(true);
          setInput((value) => value || lastQuestion.current);
          if (isAbort) setNotice("Reply stopped. Any partial answer is incomplete.");
        } else {
          setInput(""); setNotice("Reply complete."); setRetryNeeded(false);
        }
      },
    });
  }
  const [chat, setChat] = useState(() => new Chat({ id: "empty-trip-chat" }));
  const helpers = useChat({ chat, throttle: 60 });
  const busy = helpers.status === "submitted" || helpers.status === "streaming";

  useEffect(() => { currentId.current = chat.id; return () => { void chat.stop(); }; }, [chat]);
  useEffect(() => {
    if (pathname !== "/itinerary" || disabled) void chat.stop();
  }, [pathname, disabled, chat]);

  function resetConversation() {
    void chat.stop();
    const next = makeChat();
    currentId.current = next.id;
    setChat(next); setInput(""); setNotice(""); setRetryNeeded(false); setIncomplete([]);
    sending.current = false; lastQuestion.current = "";
  }
  function body() { return result ? { tripRequest: result.request, itinerary: result.itinerary } : {}; }
  function canFit(text: string) {
    const messages = helpers.messages.map((message) => ({ id: message.id, role: message.role, parts: message.parts.filter((part) => part.type === "text") }));
    return new TextEncoder().encode(JSON.stringify({ ...body(), messages: [...messages, { id: "next", role: "user", parts: [{ type: "text", text }] }] })).byteLength <= CHAT_BODY_LIMIT;
  }
  async function send() {
    const text = input.trim();
    if (sending.current || busy || disabled || !result || pathname !== "/itinerary" || retryNeeded || !text || text.length > CHAT_TEXT_LIMIT || helpers.messages.length >= CHAT_MESSAGE_LIMIT - 1) return;
    if (!canFit(text)) { setNotice("This conversation is too large. Clear it to ask another question."); return; }
    sending.current = true; lastQuestion.current = text;
    setInput(""); setNotice("Preparing your reply.");
    try { await helpers.sendMessage({ text }, { body: body() }); }
    finally { sending.current = false; }
  }
  async function retry() {
    if (sending.current || busy || disabled || !result || pathname !== "/itinerary") return;
    sending.current = true; setNotice("Retrying your question.");
    try { await helpers.regenerate({ body: body() }); }
    finally { sending.current = false; }
  }
  function dismissFailure() {
    helpers.clearError(); setRetryNeeded(false); setInput(""); setNotice("");
  }
  return { ...helpers, busy, input, setInput, notice, retryNeeded, incomplete, send, retry, dismissFailure, resetConversation };
}
