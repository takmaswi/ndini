export const PREVIEW_CIRCLE_ID = "00000000-0000-4000-8000-000000000001";

export const previewEnabled = process.env.NEXT_PUBLIC_NDINI_PREVIEW === "true";

export function isPreviewCircle(circleId: string): boolean {
  return previewEnabled && circleId === PREVIEW_CIRCLE_ID;
}
