import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { redirect } from "next/navigation";

import { FocusAreaDetailScreen } from "@/components/focus-areas/focus-area-detail-screen";
import { queryKeys } from "@/lib/app-api";
import { getQueryClient } from "@/lib/query-client";
import { getAuthedContext, getFocusAreaDetail } from "@/lib/server/app-data";

type FocusAreaDetailPageProps = {
  params: Promise<{ focusAreaId: string }>;
};

export default async function FocusAreaDetailPage({ params }: FocusAreaDetailPageProps) {
  const [{ focusAreaId }, context] = await Promise.all([params, getAuthedContext()]);
  if (!context) {
    redirect("/");
  }

  const queryClient = getQueryClient();
  const detail = await getFocusAreaDetail(context, focusAreaId);
  // Only seed the cache on success; a missing area falls through to the screen's error state.
  if (detail) {
    queryClient.setQueryData(queryKeys.focusArea(focusAreaId), detail);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <FocusAreaDetailScreen focusAreaId={focusAreaId} />
    </HydrationBoundary>
  );
}
