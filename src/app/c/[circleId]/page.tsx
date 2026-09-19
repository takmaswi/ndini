import { redirect } from "next/navigation";

export default async function CircleIndex({ params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = await params;
  redirect(`/c/${circleId}/dashboard`);
}
