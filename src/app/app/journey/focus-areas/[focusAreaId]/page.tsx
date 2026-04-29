import { FocusAreaDetailScreen } from "@/components/focus-areas/focus-area-detail-screen";

type FocusAreaDetailPageProps = {
  params: Promise<{ focusAreaId: string }>;
};

export default async function FocusAreaDetailPage({ params }: FocusAreaDetailPageProps) {
  const { focusAreaId } = await params;

  return <FocusAreaDetailScreen focusAreaId={focusAreaId} />;
}
