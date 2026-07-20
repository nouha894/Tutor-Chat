"use client";

import { useRef, useState, useEffect } from "react";
import styles from "./Chat.module.css";

type Role = "user" | "assistant";
interface Message {
  role: Role;
  content: string;
}

const WELCOME: Message = {
  role: "assistant",
  content:
    "Hi! I'm here to help you finish P1: Pig Latin — but I won't write or complete the solution for you. Paste what you have so far (even if it's broken or incomplete) and tell me what's going wrong, and I'll help you work through it.",
};

export default function Chat({ assignmentId }: { assignmentId: string }) {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const next = [...messages, { role: "user" as Role, content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, assignmentId }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: data.reply ?? data.error ?? "Something went wrong. Try again.",
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Connection hiccup — try sending that again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.log} ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? styles.userRow : styles.botRow}>
            <div className={styles.avatar}>{m.role === "user" ? "you" : "tutor"}</div>
            <div className={m.role === "user" ? styles.userBubble : styles.botBubble}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className={styles.botRow}>
            <div className={styles.avatar}>tutor</div>
            <div className={styles.botBubble}>
              <span className={styles.typing}>
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        )}
      </div>

      <div className={styles.inputBar}>
        <textarea
          className={styles.textarea}
          placeholder="Paste your code or ask a question…  (Enter to send, Shift+Enter for a new line)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={3}
        />
        <button className={styles.sendBtn} onClick={send} disabled={loading || !input.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}
