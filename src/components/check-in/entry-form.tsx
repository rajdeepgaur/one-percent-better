"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { CHECKIN_CATEGORIES } from "@/lib/checkin";

import { Button } from "@/components/ui/button";

export function EntryForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [timezone] = useState(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return detected || "UTC";
  });
  const [content, setContent] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return sessionStorage.getItem("today-entry-draft") || "";
  });
  const [category, setCategory] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return sessionStorage.getItem("today-entry-category") || "";
  });
  const categoryIds = useMemo(
    () =>
      Object.fromEntries(
        CHECKIN_CATEGORIES.map((category) => [
          category,
          `category-${category.toLowerCase().replace(/\s+/g, "-")}`,
        ])
      ),
    []
  );

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = content.trim();
    if (trimmed.length < 3) {
      toast("Progress entry required", {
        description: "Write one small win before submitting.",
      });
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/check-in", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: trimmed,
            category: category || undefined,
            timezone,
          }),
        });

        const payload = (await response.json().catch(() => null)) as
          | { status?: string }
          | null;

        if (response.status === 401 || payload?.status === "session_expired") {
          toast("Session expired", {
            description: "Please sign in again.",
          });
          router.push("/");
          return;
        }

        if (payload?.status === "validation_error") {
          toast("Progress entry required", {
            description: "Write one small win before submitting.",
          });
          return;
        }

        if (payload?.status === "duplicate") {
          toast("Already checked in today", {
            description: "You already got 1% better today.",
          });
          await queryClient.invalidateQueries({ queryKey: ["tab", "today"] });
          await queryClient.invalidateQueries({ queryKey: ["tab", "journey"] });
          return;
        }

        if (!response.ok || payload?.status === "save_failed") {
          toast("Couldn't save entry", {
            description: "Couldn’t save your progress. Try again.",
          });
          return;
        }

        toast.success("Saved", {
          description: "You got 1% better today.",
        });
        setContent("");
        setCategory("");
        sessionStorage.removeItem("today-entry-draft");
        sessionStorage.removeItem("today-entry-category");
        await queryClient.invalidateQueries({ queryKey: ["tab", "today"] });
        await queryClient.invalidateQueries({ queryKey: ["tab", "journey"] });
      } catch {
        toast("Couldn't save entry", {
          description: "Couldn’t save your progress. Try again.",
        });
      }
    });
  };

  useEffect(() => {
    sessionStorage.setItem("today-entry-draft", content);
  }, [content]);

  useEffect(() => {
    sessionStorage.setItem("today-entry-category", category);
  }, [category]);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="timezone" value={timezone} />

      <label htmlFor="daily-content" className="sr-only">
        Daily progress entry
      </label>
      <textarea
        id="daily-content"
        name="content"
        minLength={3}
        maxLength={280}
        rows={4}
        placeholder="Even a small win counts..."
        value={content}
        onChange={(event) => setContent(event.target.value)}
        disabled={isPending}
        className="w-full resize-none rounded-xl border border-line bg-card px-4 py-3 text-base text-foreground outline-none ring-brand/30 placeholder:text-muted focus:ring-2"
      />

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-muted">
          Optional Category
        </legend>
        <div className="flex flex-wrap gap-2">
          {CHECKIN_CATEGORIES.map((option) => (
            <label
              key={option}
              htmlFor={categoryIds[option]}
              className="cursor-pointer rounded-full border border-line bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors has-[input:checked]:border-brand has-[input:checked]:bg-accent"
            >
              <input
                id={categoryIds[option]}
                type="radio"
                name="category"
                value={option}
                checked={category === option}
                onChange={(event) => setCategory(event.target.value)}
                disabled={isPending}
                className="sr-only"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>

      <Button
        type="submit"
        disabled={isPending}
        className="h-12 w-full rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
      >
        {isPending ? "Submitting..." : "Submit Today's Entry"}
      </Button>
    </form>
  );
}