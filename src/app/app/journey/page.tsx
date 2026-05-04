import { JourneyScreen } from "@/components/app/screens/journey-screen";

type JourneyPageProps = {
  searchParams?: Promise<{
    section?: string;
  }>;
};

export default async function JourneyPage({ searchParams }: JourneyPageProps) {
  const params = (await searchParams) ?? {};
  return <JourneyScreen initialSection={params.section === "focus-areas" ? "focus-areas" : "journal"} />;
}
