import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { redirect } from "next/navigation";

import { ProfileScreen } from "@/components/app/screens/profile-screen";
import { queryKeys } from "@/lib/app-api";
import { getQueryClient } from "@/lib/query-client";
import { getAuthedContext, getProfileData } from "@/lib/server/app-data";

export default async function ProfilePage() {
  const context = await getAuthedContext();
  if (!context) {
    redirect("/");
  }

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.profile,
    queryFn: () => getProfileData(context),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProfileScreen />
    </HydrationBoundary>
  );
}
