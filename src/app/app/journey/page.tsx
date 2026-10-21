import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { redirect } from "next/navigation";

import { JourneyScreen } from "@/components/app/screens/journey-screen";
import { queryKeys } from "@/lib/app-api";
import { getQueryClient } from "@/lib/query-client";
import { getAuthedContext, getJourneyData } from "@/lib/server/app-data";

type JourneyPageProps = {
  searchParams?: Promise<{
    section?: string;
  }>;
};

export default async function JourneyPage({ searchParams }: JourneyPageProps) {
  const [params, context] = await Promise.all([searchParams, getAuthedContext()]);
  if (!context) {
    redirect("/");
  }

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.journey,
    queryFn: () => getJourneyData(context),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <JourneyScreen initialSection={params?.section === "focus-areas" ? "focus-areas" : "journal"} />
    </HydrationBoundary>
  );
}
