"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { CHECKIN_CATEGORIES } from "@/lib/checkin";
import { trackPendoEvent } from "@/lib/pendo";

import { Button } from "@/components/ui/button";

type FocusAreaOption = {
  id: string;
  title: string;
};

type EntryFormProps = {
  focusAreas: FocusAreaOption[];
};

export function EntryForm({ focusAreas }: EntryFormProps) {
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
  const [selectedFocusAreaIds, setSelectedFocusAreaIds] = useState<string[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }

    const stored = sessionStorage.getItem("today-entry-focus-areas");
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored) as string[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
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

  const openFocusAreas = () => {
    router.push("/app/journey?section=focus-areas");
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = content.trim();
    if (trimmed.length < 3) {
      toast("Progress entry required", {
        description: "Write one small win before submitting.",
      });
      return;
    }

    // Pendo: check-in submission that the API did not save.
    const trackRejected = (reason: "duplicate" | "validation_error" | "save_failed") => {
      trackPendoEvent("daily_checkin_rejected", {
        reason,
        category: category || "none",
        focus_area_count: selectedFocusAreaIds.length,
        content_length: trimmed.length,
        timezone,
      });
    };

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
            focusAreaIds: selectedFocusAreaIds,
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
          trackRejected("validation_error");
          toast("Progress entry required", {
            description: "Write one small win before submitting.",
          });
          return;
        }

        if (payload?.status === "duplicate") {
          trackRejected("duplicate");
          toast("Already checked in today", {
            description: "You already got 1% better today.",
          });
          await queryClient.invalidateQueries({ queryKey: ["tab", "today"] });
          await queryClient.invalidateQueries({ queryKey: ["tab", "journey"] });
          return;
        }

        if (!response.ok || payload?.status === "save_failed") {
          trackRejected("save_failed");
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
        setSelectedFocusAreaIds([]);
        sessionStorage.removeItem("today-entry-draft");
        sessionStorage.removeItem("today-entry-category");
        sessionStorage.removeItem("today-entry-focus-areas");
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

  useEffect(() => {
    sessionStorage.setItem(
      "today-entry-focus-areas",
      JSON.stringify(selectedFocusAreaIds)
    );
  }, [selectedFocusAreaIds]);

  const toggleFocusArea = (focusAreaId: string) => {
    setSelectedFocusAreaIds((current) => {
      if (current.includes(focusAreaId)) {
        return current.filter((id) => id !== focusAreaId);
      }

      return [...current, focusAreaId];
    });
  };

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

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wide text-muted">
          Which Focus Area did this move forward?
        </legend>
        {focusAreas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface p-4 text-sm text-muted">
            <p>Add a Focus Area to connect daily progress with direction.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openFocusAreas}
              className="mt-3 rounded-full"
            >
              Add Focus Area
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {focusAreas.map((focusArea) => {
              const selected = selectedFocusAreaIds.includes(focusArea.id);

              return (
                <button
                  key={focusArea.id}
                  type="button"
                  onClick={() => toggleFocusArea(focusArea.id)}
                  disabled={isPending}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? "border-brand bg-accent text-brand-strong"
                      : "border-line bg-card text-foreground"
                  }`}
                >
                  {focusArea.title}
                </button>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openFocusAreas}
              className="rounded-full"
            >
              Add Focus Area
            </Button>
          </div>
        )}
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