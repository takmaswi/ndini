import { notFound } from "next/navigation";
import { FamilyDemo } from "@/components/demo/family";
const sections = ["diary","memories","people","care"];
export function generateStaticParams() { return sections.map(section => ({section})); }
export default async function DemoSection({params}:{params:Promise<{section:string}>}) {
  const {section} = await params;
  if (!sections.includes(section)) notFound();
  return <FamilyDemo section={section} />;
}
