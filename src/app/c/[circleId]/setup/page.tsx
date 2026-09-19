import { SetupOverview } from "./overview";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const params = await searchParams;
  return <SetupOverview inviteLead={params.invite === "lead"} />;
}
