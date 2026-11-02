"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { type FocusAreaSummary } from "@/lib/app-api";
import { trackPendoEvent } from "@/lib/pendo";

type FocusAreasPanelProps = {
  focusAreas: FocusAreaSummary[];
};

export function FocusAreasPanel({ focusAreas }: FocusAreasPanelProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editWhy, setEditWhy] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "paused" | "completed">(
    "active"
  );

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["tab", "journey"] });
    await queryClient.invalidateQueries({ queryKey: ["tab", "today"] });
  };

  const onCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedWhy = why.trim();

    if (trimmedTitle.length < 2) {
      toast("Add a focus area", {
        description: "Write what you're getting better at.",
      });
      return;
    }

    const existingFocusAreaCount = focusAreas.length;

    startTransition(async () => {
      try {
        const response = await fetch("/api/app/focus-areas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: trimmedTitle,
            why: trimmedWhy || undefined,
          }),
        });

        const payload = (await response.json().catch(() => null)) as
          | { status?: string; data?: { id?: string } }
          | null;

        if (response.status === 401 || payload?.status === "session_expired") {
          toast("Session expired", {
            description: "Please sign in again.",
          });
          router.replace("/");
          return;
        }

        if (payload?.status === "validation_error") {
          toast("Couldn’t create focus area", {
            description: "Use a short clear title.",
          });
          return;
        }

        if (!response.ok || payload?.status !== "ok") {
          toast("Couldn’t create focus area", {
            description: "Something went wrong. Try again.",
          });
          return;
        }

        // Pendo: new focus area stored.
        trackPendoEvent("focus_area_created", {
          focus_area_id: payload?.data?.id || null,
          title_length: trimmedTitle.length,
          has_why: trimmedWhy.length > 0,
          existing_focus_area_count: existingFocusAreaCount,
        });

        setTitle("");
        setWhy("");
        toast.success("Focus area added", {
          description: "Great direction. Keep showing up.",
        });
        await invalidate();
      } catch {
        toast("Couldn’t create focus area", {
          description: "Something went wrong. Try again.",
        });
      }
    });
  };

  const startEditing = (focusArea: FocusAreaSummary) => {
    setEditingId(focusArea.id);
    setEditTitle(focusArea.title);
    setEditWhy(focusArea.why || "");
    setEditStatus(focusArea.status);
  };

  const onSaveEdit = (focusAreaId: string) => {
    const trimmedTitle = editTitle.trim();
    const trimmedWhy = editWhy.trim();

    if (trimmedTitle.length < 2) {
      toast("Title too short", {
        description: "Use at least 2 characters.",
      });
      return;
    }

    const original = focusAreas.find((focusArea) => focusArea.id === focusAreaId);
    const newStatus = editStatus;

    startTransition(async () => {
      try {
        const response = await fetch(`/api/app/focus-areas/${focusAreaId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: trimmedTitle,
            why: trimmedWhy,
            status: editStatus,
          }),
        });

        const payload = (await response.json().catch(() => null)) as
          | { status?: string }
          | null;

        if (response.status === 401 || payload?.status === "session_expired") {
          router.replace("/");
          return;
        }

        if (!response.ok || payload?.status !== "ok") {
          toast("Couldn’t update focus area", {
            description: "Please try again.",
          });
          return;
        }

        // Pendo: saved edit that changed the focus area status.
        if (original && original.status !== newStatus) {
          trackPendoEvent("focus_area_status_changed", {
            focus_area_id: focusAreaId,
            previous_status: original.status,
            new_status: newStatus,
            title_changed: original.title !== trimmedTitle,
            why_changed: (original.why || "") !== trimmedWhy,
            progress_logs: original.progressLogs,
            momentum: original.momentum,
          });
        }

        setEditingId(null);
        toast.success("Focus area updated", {
          description: "Your direction is up to date.",
        });
        await invalidate();
      } catch {
        toast("Couldn’t update focus area", {
          description: "Please try again.",
        });
      }
    });
  };

  const onArchive = (focusAreaId: string) => {
    const original = focusAreas.find((focusArea) => focusArea.id === focusAreaId);

    startTransition(async () => {
      try {
        const response = await fetch(`/api/app/focus-areas/${focusAreaId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "archived" }),
        });

        const payload = (await response.json().catch(() => null)) as
          | { status?: string }
          | null;

        if (!response.ok || payload?.status !== "ok") {
          toast("Couldn’t archive focus area", {
            description: "Please try again.",
          });
          return;
        }

        // Pendo: focus area archived (abandoned).
        trackPendoEvent("focus_area_archived", {
          focus_area_id: focusAreaId,
          previous_status: original?.status || null,
          progress_logs: original?.progressLogs ?? null,
          momentum: original?.momentum || null,
          last_worked_on_label: original?.lastWorkedOnLabel || null,
        });

        toast.success("Focus area archived", {
          description: "You can always create a new direction later.",
        });
        await invalidate();
      } catch {
        toast("Couldn’t archive focus area", {
          description: "Please try again.",
        });
      }
    });
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">What are you getting better at?</h2>
        <form onSubmit={onCreate} className="mt-4 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Learn React deeply"
            maxLength={80}
            disabled={isPending}
            className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-foreground outline-none ring-brand/30 placeholder:text-muted focus:ring-2"
          />
          <textarea
            value={why}
            onChange={(event) => setWhy(event.target.value)}
            placeholder="Why this matters (optional)"
            maxLength={240}
            rows={3}
            disabled={isPending}
            className="w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm text-foreground outline-none ring-brand/30 placeholder:text-muted focus:ring-2"
          />
          <Button
            type="submit"
            className="h-10 w-full rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
            disabled={isPending}
          >
            Add Focus Area
          </Button>
        </form>
      </section>

      {focusAreas.length === 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">
          Your direction starts here. Add your first Focus Area and connect daily check-ins to it.
        </section>
      ) : (
        <section className="space-y-3">
          {focusAreas.map((focusArea) => {
            const isEditing = editingId === focusArea.id;

            return (
              <article key={focusArea.id} className="rounded-2xl border border-line bg-card p-4">
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      maxLength={80}
                      disabled={isPending}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none ring-brand/30 focus:ring-2"
                    />
                    <textarea
                      value={editWhy}
                      onChange={(event) => setEditWhy(event.target.value)}
                      rows={3}
                      maxLength={240}
                      disabled={isPending}
                      className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none ring-brand/30 focus:ring-2"
                    />
                    <select
                      value={editStatus}
                      onChange={(event) =>
                        setEditStatus(
                          event.target.value as "active" | "paused" | "completed"
                        )
                      }
                      disabled={isPending}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none ring-brand/30 focus:ring-2"
                    >
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="completed">Completed</option>
                    </select>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="h-9 flex-1 rounded-lg"
                        disabled={isPending}
                        onClick={() => onSaveEdit(focusArea.id)}
                        type="button"
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 flex-1 rounded-lg border-line"
                        disabled={isPending}
                        onClick={() => setEditingId(null)}
                        type="button"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">{focusArea.title}</h3>
                        {focusArea.why ? (
                          <p className="mt-1 text-sm text-muted">{focusArea.why}</p>
                        ) : null}
                      </div>
                      <span className="rounded-full bg-accent px-2 py-1 text-[11px] font-semibold text-brand-strong">
                        {focusArea.status}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
                      <p>{focusArea.momentum}</p>
                      <p className="text-right">{focusArea.progressLogs} logs</p>
                      <p className="col-span-2">Last worked on: {focusArea.lastWorkedOnLabel}</p>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button asChild size="sm" variant="outline" className="h-8 rounded-lg border-line">
                        <Link href={`/app/journey/focus-areas/${focusArea.id}`}>Open</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-lg border-line"
                        onClick={() => startEditing(focusArea)}
                        type="button"
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-lg text-muted"
                        onClick={() => onArchive(focusArea.id)}
                        type="button"
                      >
                        Archive
                      </Button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
