"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Send, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  created_at?: string;
}

interface ScanContextBanner {
  productName: string;
  verdict: string;
  scanId: string;
}

const SUGGESTED_QUESTIONS = [
  "What is sodium caseinate?",
  "Is whey safe if I'm lactose intolerant?",
  "What does 'may contain traces' actually mean?",
];

function verdictClasses(verdict: string): string {
  switch (verdict) {
    case "SAFE":
      return "bg-status-safe-bg text-status-safe";
    case "CAUTION":
      return "bg-status-caution-bg text-status-caution";
    case "AVOID":
      return "bg-status-avoid-bg text-status-avoid";
    default:
      return "bg-status-unknown-bg text-status-unknown";
  }
}

export function AssistantChat({
  initialMessages,
  scanBanner,
}: {
  initialMessages: ChatMessage[];
  scanBanner: ScanContextBanner | null;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function handleClearChat() {
    setIsClearing(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/chat", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not clear chat history.");
      }
      setMessages([]);
      setConfirmClear(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not clear chat history."
      );
    } finally {
      setIsClearing(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || isSending) return;

    setInput("");
    setIsSending(true);
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: message }]);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          ...(scanBanner ? { scanId: scanBanner.scanId } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "The assistant is unavailable right now.");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The assistant is unavailable right now."
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Card className="flex min-h-[500px] flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          SafePlate AI Assistant
        </CardTitle>
        <CardDescription>
          Ask about unfamiliar ingredients, allergen matches, or a scan&apos;s
          verdict.
        </CardDescription>
        {messages.length > 0 && !confirmClear && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClear(true)}
            disabled={isSending || isClearing}
            className="min-h-[44px] text-muted-foreground hover:text-status-avoid"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear chat
          </Button>
        )}
        {confirmClear && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearChat}
              disabled={isClearing}
              className="min-h-[44px]"
            >
              {isClearing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Delete all messages"
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(false)}
              disabled={isClearing}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {scanBanner && (
          <Link
            href={`/scan/${scanBanner.scanId}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 transition-colors hover:bg-muted"
          >
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
              {scanBanner.productName || "Scanned Label"}
            </span>
            <span
              className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${verdictClasses(scanBanner.verdict)}`}
            >
              {scanBanner.verdict === "UNABLE_TO_VERIFY"
                ? "UNVERIFIED"
                : scanBanner.verdict}
            </span>
          </Link>
        )}

        <div
          ref={scrollRef}
          className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-border bg-background p-4"
          aria-live="polite"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
              <ShieldCheck
                className="h-8 w-8 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="max-w-sm text-sm text-muted-foreground">
                Hi! I&apos;m the SafePlate AI Assistant. Ask me about any
                ingredient, allergen match, or scan verdict.
              </p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "mr-auto border border-border bg-muted/50 text-foreground"
                }`}
              >
                {message.content}
              </div>
            ))
          )}
          {isSending && (
            <div className="mr-auto flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Thinking…
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-status-avoid/30 bg-status-avoid-bg px-4 py-3 text-sm text-status-avoid"
          >
            {error}
          </div>
        )}

        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => setInput(question)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about an ingredient or a scan…"
            aria-label="Ask the SafePlate assistant"
            maxLength={2000}
            disabled={isSending}
            className="min-h-[44px] flex-1 rounded-xl border border-input bg-background px-3.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          />
          <Button
            type="submit"
            disabled={isSending || input.trim().length === 0}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] px-4"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          Guidance only — the deterministic scan verdict always takes
          precedence. Consult your clinician for medical decisions.
        </p>
      </CardContent>
    </Card>
  );
}
