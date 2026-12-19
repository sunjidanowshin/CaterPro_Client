"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Icon from "@/components/ui/Icon";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const STARTER_QUESTIONS = [
  "Birthday party for 80 guests, budget 40,000 BDT",
  "Best packages for a corporate lunch",
  "How do I book a caterer on CaterPro?",
];

const NETWORK_ERROR =
  "I couldn't reach the catering service. Please check your internet connection and try again.";
const SERVER_ERROR =
  "The kitchen service had a problem handling that request. Please try again in a moment.";
const CONFIG_ERROR =
  "The CaterPro Assistant is not configured right now. Please try again later.";

export default function AssistantChat({ userName = "" }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, sending, error]);

  async function requestReply(conversation) {
    if (sendingRef.current) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError("");

    const endpoint = `${API_BASE}/ai/chat`;
    const currentMessage = conversation[conversation.length - 1];
    const history = conversation
      .slice(0, -1)
      .slice(-20)
      .map((message) => ({
        role: message.role,
        content: message.content,
      }));

    try {
      if (!API_BASE) {
        console.error(
          "[AssistantChat] NEXT_PUBLIC_API_URL is not configured; cannot call /ai/chat.",
        );
        setError(CONFIG_ERROR);
        return;
      }

      if (!currentMessage || currentMessage.role !== "user") {
        console.error("[AssistantChat] Cannot send chat: last message is not a user message.");
        setError(SERVER_ERROR);
        return;
      }

      let response;

      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: currentMessage.content,
            history,
          }),
          cache: "no-store",
        });
      } catch (networkError) {
        console.error(
          `[AssistantChat] Network error calling ${endpoint}:`,
          networkError?.message || networkError,
        );
        setError(NETWORK_ERROR);
        return;
      }

      const rawBody = await response.text();
      let payload = null;

      try {
        payload = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const serverMessage =
          payload?.error ||
          payload?.message ||
          payload?.data?.error ||
          payload?.data?.message ||
          rawBody.slice(0, 300) ||
          response.statusText ||
          "Unknown server error";

        console.error(
          `[AssistantChat] /ai/chat failed with status ${response.status}: ${serverMessage}`,
        );
        setError(`${SERVER_ERROR} (HTTP ${response.status})`);
        return;
      }

      const payloadData =
        payload?.data && typeof payload.data === "object" ? payload.data : payload;
      const reply = String(payloadData?.reply ?? payload?.reply ?? "").trim();

      if (!reply) {
        console.error(
          "[AssistantChat] /ai/chat returned no reply field:",
          rawBody.slice(0, 300),
        );
        setError(SERVER_ERROR);
        return;
      }

      setMessages([...conversation, { role: "assistant", content: reply }]);
    } catch (error) {
      console.error(
        `[AssistantChat] Unexpected error calling /ai/chat:`,
        error?.message || error,
      );
      setError(SERVER_ERROR);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  function sendText(text) {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current) {
      return;
    }

    const conversation = [...messages, { role: "user", content: trimmed }];
    setMessages(conversation);
    setInput("");
    requestReply(conversation);
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendText(input);
  }

  function handleRetry() {
    if (sendingRef.current) {
      return;
    }

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage.role !== "user") {
      return;
    }

    requestReply(messages);
  }

  function handleReset() {
    if (sendingRef.current) {
      return;
    }

    setMessages([]);
    setInput("");
    setError("");
  }

  const firstName = userName ? String(userName).trim().split(" ")[0] : "";

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open CaterPro Assistant"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-content shadow-xl ring-4 ring-secondary/30 transition hover:scale-105 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
          <Icon name="message" className="h-6 w-6" />
        </button>
      ) : null}

      <AnimatePresence>
        {open ? (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            aria-label="CaterPro Assistant chat"
            className="fixed bottom-4 right-4 z-50 flex h-[min(600px,calc(100vh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-2xl sm:bottom-5 sm:right-5"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-primary/20 bg-primary px-4 py-3 text-primary-content">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/25 text-secondary-content ring-1 ring-secondary/60">
                  <Icon name="sparkles" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-serif text-base font-semibold leading-tight">
                    CaterPro Assistant
                  </p>
                  <p className="truncate text-[0.7rem] text-primary-content/75">
                    Your AI catering concierge
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={sending || messages.length === 0}
                  aria-label="Start a new conversation"
                  title="New chat"
                  className="btn btn-ghost btn-circle btn-xs text-primary-content hover:bg-primary-content/15 disabled:opacity-40"
                >
                  <Icon name="refresh" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close CaterPro Assistant"
                  className="btn btn-ghost btn-circle btn-xs text-primary-content hover:bg-primary-content/15"
                >
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/40 p-4">
              <div className="flex justify-start">
                <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-base-300 bg-base-100 px-4 py-3 text-sm leading-relaxed text-base-content/80 shadow-sm">
                  <p className="font-medium text-base-content">
                    Hi{firstName ? ` ${firstName}` : ""}! I&apos;m the CaterPro Assistant.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-base-content/60">
                    Tell me about your event, guest count, or budget and I&apos;ll help you find a
                    great catering option.
                  </p>
                </div>
              </div>

              {messages.length === 0 ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                    Try asking
                  </p>
                  {STARTER_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => sendText(question)}
                      disabled={sending}
                      className="w-full rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-left text-xs font-medium text-base-content/75 shadow-sm transition hover:border-primary/40 hover:bg-secondary/10 hover:text-primary disabled:opacity-60"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              ) : null}

              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                      message.role === "user"
                        ? "rounded-br-sm bg-primary text-primary-content"
                        : "rounded-bl-sm border border-base-300 bg-base-100 text-base-content/80"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {sending ? (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-base-300 bg-base-100 px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60" />
                    <span className="sr-only">CaterPro Assistant is typing</span>
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="flex justify-start">
                  <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-error/30 bg-error/5 px-4 py-3 text-sm leading-relaxed text-base-content/80">
                    <p className="flex items-start gap-2">
                      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                      <span>{error}</span>
                    </p>
                    {messages[messages.length - 1]?.role === "user" ? (
                      <button
                        type="button"
                        onClick={handleRetry}
                        disabled={sending}
                        className="btn btn-outline btn-error btn-xs mt-2 font-medium"
                      >
                        Try again
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-base-300 bg-base-100 p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask about packages, menus, or budgets..."
                  aria-label="Message CaterPro Assistant"
                  maxLength={2000}
                  disabled={sending}
                  className="input input-bordered input-sm min-w-0 flex-1 bg-base-100"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="btn btn-primary btn-sm btn-square shrink-0"
                >
                  {sending ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    <Icon name="send" className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-center text-[0.65rem] text-base-content/45">
                AI suggestions can make mistakes. Confirm final details with your caterer.
              </p>
            </form>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
