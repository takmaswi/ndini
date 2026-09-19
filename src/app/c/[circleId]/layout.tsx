import { CircleProvider } from "@/lib/circle/context";
import { loadCircle } from "@/lib/circle/load";
import { WorkspaceShell } from "@/components/workspace/shell";

export default async function CircleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  const value = await loadCircle(circleId);
  return (
    <CircleProvider value={value}>
      <WorkspaceShell>{children}</WorkspaceShell>
    </CircleProvider>
  );
}
