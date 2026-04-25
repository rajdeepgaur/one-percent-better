"use client";

import { useEffect, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AppApiError, fetchProfileData, type ProfileData } from "@/lib/app-api";

export function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSigningOut, startSignOut] = useTransition();
  const [isSavingName, startSaveName] = useTransition();

  const query = useQuery({
    queryKey: ["tab", "profile"],
    queryFn: fetchProfileData,
  });

  useEffect(() => {
    if (query.error instanceof AppApiError && query.error.code === "SESSION_EXPIRED") {
      router.replace("/");
    }
  }, [query.error, router]);

  const onSaveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const rawName = String(formData.get("displayName") || "");
    const trimmed = rawName.trim();

    if (!trimmed) {
      toast("Name required", {
        description: "Enter a display name.",
      });
      return;
    }

    if (trimmed.length > 40) {
      toast("Name too long", {
        description: "Keep it under 40 characters.",
      });
      return;
    }

    if (trimmed === query.data?.displayName) {
      toast("Name saved", {
        description: "Your display name is already up to date.",
      });
      return;
    }

    startSaveName(async () => {
      try {
        const response = await fetch("/api/app/profile/name", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: trimmed }),
        });

        const payload = (await response.json().catch(() => null)) as
          | { status?: string; data?: { name?: string } }
          | null;

        if (response.status === 401 || payload?.status === "session_expired") {
          toast("Session expired", {
            description: "Please sign in again.",
          });
          router.replace("/");
          return;
        }

        if (payload?.status === "validation_error") {
          toast("Name required", {
            description: "Enter a display name.",
          });
          return;
        }

        if (!response.ok || payload?.status !== "ok") {
          toast("Couldn’t update name", {
            description: "Something went wrong. Try again.",
          });
          return;
        }

        const nextName = payload.data?.name || trimmed;
        toast.success("Name updated", {
          description: "Your profile now reflects your name.",
        });

        queryClient.setQueryData<ProfileData>(["tab", "profile"], (current) =>
          current ? { ...current, displayName: nextName } : current
        );
        await queryClient.invalidateQueries({ queryKey: ["tab", "journey"] });
      } catch {
        toast("Couldn’t update name", {
          description: "Something went wrong. Try again.",
        });
      }
    });
  };

  const onSignOut = () => {
    startSignOut(async () => {
      const response = await fetch("/api/auth/signout", {
        method: "POST",
      }).catch(() => null);

      if (!response?.ok) {
        toast("Couldn&apos;t sign out", {
          description: "Please try again.",
        });
        return;
      }

      router.push("/");
      router.refresh();
    });
  };

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-5">
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-28 animate-pulse rounded-2xl border border-line bg-card" />
        </div>
      </main>
    );
  }

  if (!query.data) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-5 text-sm text-muted">
          We couldn&apos;t load your profile right now. Try again in a moment.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Profile</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Keep compounding.</h1>
          <p className="mt-1 text-sm text-muted">Make the account feel like yours.</p>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <form onSubmit={onSaveName} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="display-name" className="text-sm font-medium text-foreground">
                Display name
              </label>
              <input
                id="display-name"
                name="displayName"
                defaultValue={query.data.displayName}
                maxLength={40}
                disabled={isSavingName}
                className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-base text-foreground outline-none ring-brand/30 placeholder:text-muted focus:ring-2 disabled:opacity-60"
                placeholder="Your name"
              />
            </div>

            <Button
              type="submit"
              disabled={isSavingName}
              className="h-11 w-full rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
            >
              {isSavingName ? "Saving..." : "Save name"}
            </Button>
          </form>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-base font-semibold text-foreground">Account</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Name</dt>
              <dd className="font-medium text-foreground">{query.data.displayName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Email</dt>
              <dd className="font-medium text-foreground">{query.data.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Joined</dt>
              <dd className="font-medium text-foreground">{query.data.joinedLabel}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Settings</h2>
          <p className="mt-2 text-sm text-muted">
            Notification reminders and additional preferences are coming soon.
          </p>
        </section>

        <Button
          variant="outline"
          className="h-11 w-full rounded-xl border-line bg-card"
          onClick={onSignOut}
          disabled={isSigningOut}
        >
          {isSigningOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </main>
  );
}
