"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface TodaySummaryProps {
  sessionCount: number;
  exerciseCount: number;
  totalSets: number;
}

export function TodaySummary({ sessionCount, exerciseCount, totalSets }: TodaySummaryProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchSummary() {
      // Cache key based on today's date + workout stats — avoids re-fetching same workout
      const cacheKey = `today-summary-${new Date().toISOString().slice(0, 10)}-${sessionCount}-${exerciseCount}-${totalSets}`;
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setText(cached);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/ai/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            queryType: "general",
            customQuestion:
              "In 2-3 sentences, summarize today's workout specifically — what was done and one actionable observation. Be concise and encouraging.",
          }),
        });

        if (!res.ok || !res.body) return;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let full = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done || cancelled) break;
          const chunk = decoder.decode(value, { stream: true });
          full += chunk;
          setText(full);
        }

        if (!cancelled && full) {
          sessionStorage.setItem(cacheKey, full);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSummary();
    return () => { cancelled = true; };
  }, [sessionCount, exerciseCount, totalSets]);

  if (loading && !text) {
    return (
      <div className="flex items-center gap-2 pt-2">
        <Sparkles className="size-3.5 shrink-0 text-blue-400 animate-pulse" />
        <div className="h-3 w-48 rounded bg-muted animate-pulse" />
      </div>
    );
  }

  if (!text) return null;

  return (
    <div className="flex items-start gap-2 pt-2 border-t">
      <Sparkles className="size-3.5 shrink-0 text-blue-400 mt-0.5" />
      <div className="text-xs text-muted-foreground leading-relaxed prose prose-sm dark:prose-invert max-w-none [&>p]:m-0">
        <ReactMarkdown>{text}</ReactMarkdown>
      </div>
    </div>
  );
}
