import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { redirect } from "next/navigation";

import { TodayScreen } from "@/components/app/screens/today-screen";
import { queryKeys } from "@/lib/app-api";
import { getQueryClient } from "@/lib/query-client";
import { getAuthedContext, getTodayData } from "@/lib/server/app-data";

export default async function TodayPage() {
  const context = await getAuthedContext();
  if (!context) {
    redirect("/");
  }

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.today,
    queryFn: () => getTodayData(context),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TodayScreen />
    </HydrationBoundary>
  );
}
