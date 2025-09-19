import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type ChatCitation = { text: string; href?: string };
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
};

type ChatProps = {
  messages: ChatMessage[];
  onSend: (text: string) => Promise<void> | void;
  isSending?: boolean;
  placeholder?: string;
  className?: string;
  maxHeightClass?: string; // e.g. "max-h-80" | "h-96"
};

export default function Chat({
  messages,
  onSend,
  isSending = false,
  placeholder = "Type your question…",
  className = "",
  maxHeightClass = "h-60", // scrollable height
}: ChatProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Always keep scrolled to bottom when messages change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // smooth scroll to bottom
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  // Auto-grow textarea (simple)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  const canSend = useMemo(() => input.trim().length > 0 && !isSending, [input, isSending]);

  const submit = async () => {
    if (!canSend) return;
    const text = input.trim();
    setInput("");
    await onSend(text);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Scrollable message area */}
      <div
        ref={scrollRef}
        className={`w-full overflow-y-auto rounded-lg border border-gray-200 bg-white p-3 ${maxHeightClass}`}
      >
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 280, damping: 24, mass: 0.6 }}
              className={`mb-3 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] shadow-sm ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white rounded-2xl rounded-br-sm"
                    : "bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm"
                } px-4 py-2 text-sm`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.citations && m.citations.length > 0 && (
                  <div className={`mt-2 text-[12px] ${m.role === "user" ? "text-indigo-100" : "text-blue-600"}`}>
                    Citations:{" "}
                    {m.citations.map((c, i) => (
                      <a
                        key={i}
                        href={c.href || "#"}
                        className={`underline ${m.role === "user" ? "decoration-indigo-200" : ""} mr-2`}
                      >
                        {c.text}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          {isSending && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-3 flex justify-start"
            >
              <div className="max-w-[80%] bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm px-4 py-2 text-sm shadow-sm">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse delay-150" />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse delay-300" />
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Composer */}
      <div className="mt-3 flex items-end gap-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          rows={1}
          className="flex-1 resize-none rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Type your question"
        />
        <button
          onClick={submit}
          disabled={!canSend}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            canSend ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-gray-200 text-gray-500 cursor-not-allowed"
          }`}
        >
          Send
        </button>
      </div>
    </div>
  );
}
