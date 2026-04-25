import { redirect } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signInWithGoogle } from "./actions";

export default async function Home() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/app");
  }

  return (
    <div className="grid-glow min-h-screen">
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-6 py-8 sm:px-8">
        <section className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold tracking-wide text-brand">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Daily Progress Platform
          </div>

          <div className="space-y-4">
            <p className="font-serif text-5xl italic leading-none text-brand-strong">
              1% Better
            </p>
            <h1 className="text-pretty text-3xl font-semibold leading-tight text-foreground">
              Small progress compounds.
            </h1>
            <p className="max-w-sm text-base leading-relaxed text-muted">
              Show up daily. Move forward by 1%. Build momentum through
              consistent check-ins that take less than 30 seconds.
            </p>
          </div>

          <blockquote className="rounded-2xl border border-line/70 bg-surface p-4 text-base text-foreground/90 shadow-sm">
            &ldquo;How did you get 1% better today?&rdquo;
          </blockquote>
        </section>

        <section className="space-y-4 pb-3">
          <form action={signInWithGoogle}>
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full justify-between rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-lg shadow-brand/20 hover:bg-brand-strong"
            >
              Continue with Google
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>
          <p className="text-center text-xs leading-relaxed text-muted">
            By continuing, you agree to build with consistency over perfection.
          </p>
        </section>
      </main>
    </div>
  );
}
