import { notFound } from "next/navigation";
import { Workspace } from "@/components/account/workspace";
const sections = ["diary", "memories", "people", "care", "settings"];
export function generateStaticParams() { return sections.map((section) => ({ section })); }
export default async function AppSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <Workspace section={section} />;
}
