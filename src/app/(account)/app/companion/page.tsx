import type { Metadata } from "next";
import { AccountCompanion } from "@/components/account/companion";
export const metadata: Metadata = { title: "Companion" };
export default function AppCompanion() { return <AccountCompanion />; }
