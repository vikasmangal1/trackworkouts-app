"use client";

import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Bot, TrendingUp, Moon, Salad, MessageCircle, Loader2, AlertCircle, CornerDownLeft } from "lucide-react";
import type { CoachQueryType, ExerciseDTO } from "@/lib/types";

const QUERY_TYPES: {
  value: CoachQueryType;
  label: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    value: "progressive_overload",
    label: "Progressive Overload",
    description: "Should I increase weight or reps?",
    icon: <TrendingUp className="size-4" />,
  },
  {
    value: "rest_recommendation",
    label: "Rest Day Advice",
    description: "Do I need a rest day today?",
    icon: <Moon className="size-4" />,
  },
  {
    value: "nutrition_tips",
    label: "Nutrition Tips",
    description: "Fuel my training better",
    icon: <Salad className="size-4" />,
  },
  {
    value: "general",
    label: "Ask Anything",
    description: "Open-ended coaching question",
    icon: <MessageCircle className="size-4" />,
  },
];

interface ThreadMessage {
  role: "user" | "assistant";
  label?: string;
  question?: string;
  content: string;
}

export default function CoachPage() {
  const [queryType, setQueryType] = useState<CoachQueryType>("progressive_overload");
  const [exercises, setExercises] = useState<ExerciseDTO[]>([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [customQuestion, setCustomQuestion] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState("");
  const [thread, setThread] = useState<ThreadMessage[]>([]);
  const [followUpText, setFollowUpText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/exercises")
      .then((r) => r.json())
      .then((data: ExerciseDTO[]) => {
        setExercises(data);
        if (data.length > 0) setSelectedExerciseId(data[0].id);
      });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread, isStreaming]);

  const streamResponse = async (
    body: object,
    onChunk: (chunk: string) => void
  ): Promise<boolean> => {
    const res = await fetch("/api/ai/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError((err as { error?: string }).error ?? "Something went wrong");
      return false;
    }

    if (!res.body) { setError("No response body"); return false; }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      onChunk(decoder.decode(value, { stream: true }));
    }
    return true;
  };

  const appendChunk = (chunk: string) => {
    setThread((prev) => {
      const updated = [...prev];
      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        content: updated[updated.length - 1].content + chunk,
      };
      return updated;
    });
  };

  const handleAsk = async () => {
    setIsStreaming(true);
    setError("");
    setThread([]);
    setFollowUpText("");

    const label = QUERY_TYPES.find((t) => t.value === queryType)?.label ?? queryType;

    setThread([
      { role: "user", label, question: queryType === "general" ? customQuestion || undefined : undefined, content: "" },
      { role: "assistant", content: "" },
    ]);

    try {
      await streamResponse(
        {
          queryType,
          exerciseId: queryType === "progressive_overload" ? selectedExerciseId || undefined : undefined,
          customQuestion: queryType === "general" ? customQuestion || undefined : undefined,
        },
        appendChunk
      );
    } catch {
      setError("Failed to connect to AI. Check your API key.");
      setThread([]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleFollowUp = async () => {
    if (!followUpText.trim() || isStreaming) return;

    const lastAi = [...thread].reverse().find((m) => m.role === "assistant");
    const lastUser = [...thread].reverse().find((m) => m.role === "user");
    if (!lastAi) return;

    const priorQuestion = lastUser?.question ?? lastUser?.label ?? "";
    const currentFollowUp = followUpText;

    setThread((prev) => [
      ...prev,
      { role: "user", question: currentFollowUp, content: "" },
      { role: "assistant", content: "" },
    ]);
    setFollowUpText("");
    setIsStreaming(true);

    try {
      await streamResponse(
        {
          queryType: "general",
          customQuestion: currentFollowUp,
          priorExchange: { question: priorQuestion, answer: lastAi.content },
        },
        appendChunk
      );
    } catch {
      setError("Failed to send follow-up.");
    } finally {
      setIsStreaming(false);
    }
  };

  const hasResponse = thread.some((m) => m.role === "assistant" && m.content);

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950">
          <Bot className="size-5 text-blue-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Coach</h1>
          <p className="text-sm text-muted-foreground">Powered by Claude</p>
        </div>
      </div>

      {/* Query type selector */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        {QUERY_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            onClick={() => { setQueryType(type.value); setThread([]); setError(""); }}
            className={cn(
              "flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
              queryType === type.value
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card hover:bg-muted/50"
            )}
          >
            <div className="flex items-center gap-1.5">
              {type.icon}
              <span className="text-xs font-semibold">{type.label}</span>
            </div>
            <p className={cn(
              "text-[11px] leading-snug",
              queryType === type.value ? "text-background/70" : "text-muted-foreground"
            )}>
              {type.description}
            </p>
          </button>
        ))}
      </div>

      {/* Context inputs */}
      {queryType === "progressive_overload" && (
        <div className="mb-4 space-y-1.5">
          <Label>Focus exercise (optional)</Label>
          <Select
            value={selectedExerciseId || "all"}
            onValueChange={(v) => setSelectedExerciseId(v === "all" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All exercises" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All exercises</SelectItem>
              {exercises.map((ex) => (
                <SelectItem key={ex.id} value={ex.id}>{ex.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {queryType === "general" && !thread.length && (
        <div className="mb-4 space-y-1.5">
          <Label htmlFor="custom-q">Your question</Label>
          <Textarea
            id="custom-q"
            placeholder="e.g. Should I add a 4th training day? How do I fix my bench press plateau?"
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </div>
      )}

      <Button
        className="w-full gap-2 mb-6"
        onClick={handleAsk}
        disabled={isStreaming}
        size="lg"
      >
        {isStreaming && !thread.length ? (
          <><Loader2 className="size-4 animate-spin" />Thinking...</>
        ) : (
          <><Bot className="size-4" />Get AI Insights</>
        )}
      </Button>

      {/* Error */}
      {error && (
        <Card className="border-destructive mb-4">
          <CardContent className="pt-4 pb-4 flex items-start gap-3">
            <AlertCircle className="size-4 text-destructive mt-0.5 shrink-0" />
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Conversation thread */}
      {thread.length > 0 && (
        <div className="space-y-3">
          {thread.map((msg, i) =>
            msg.role === "user" ? (
              <div key={i} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-foreground px-3.5 py-2 text-background text-sm">
                  {msg.question ? msg.question : <span className="font-medium">{msg.label}</span>}
                </div>
              </div>
            ) : (
              <div key={i} className="flex gap-2.5 items-start">
                <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950 mt-0.5">
                  <Bot className="size-3.5 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0 text-sm">
                  {msg.content ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-li:my-0 prose-ul:my-1">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                      {isStreaming && i === thread.length - 1 && (
                        <span className="inline-block w-1.5 h-3.5 bg-foreground animate-pulse align-middle ml-0.5" />
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-4/5" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Follow-up input */}
          {hasResponse && !isStreaming && (
            <div className="flex gap-2 pt-2">
              <Input
                placeholder="Ask a follow-up..."
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleFollowUp(); }
                }}
                className="h-9 text-sm"
                autoFocus
              />
              <Button
                size="icon"
                className="size-9 shrink-0"
                onClick={handleFollowUp}
                disabled={!followUpText.trim()}
                type="button"
              >
                <CornerDownLeft className="size-4" />
              </Button>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}

      {/* Empty state */}
      {!thread.length && !error && (
        <div className="text-center py-8 text-muted-foreground">
          <Bot className="size-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">Select a topic and tap "Get AI Insights"</p>
          <p className="text-xs mt-1">Claude will analyze your recent workout data</p>
        </div>
      )}
    </div>
  );
}
