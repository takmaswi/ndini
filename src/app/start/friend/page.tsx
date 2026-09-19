import type { Metadata } from "next";
import { FriendStart } from "./friend-start";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t("start.friendTitle") };

export default function FriendStartPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <FriendStart />
    </main>
  );
}
