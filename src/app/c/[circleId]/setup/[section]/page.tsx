import { notFound } from "next/navigation";
import { SETUP_SECTIONS, type SetupSection } from "@/lib/permissions";
import { WizardStep } from "./wizard-step";

export default async function SetupSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!SETUP_SECTIONS.includes(section as SetupSection)) notFound();
  return <WizardStep section={section as SetupSection} />;
}
