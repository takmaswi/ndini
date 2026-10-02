import type { Metadata } from "next";
import { Workspace } from "@/components/account/workspace";
export const metadata: Metadata = { title: "Your circle" };
export default function AppHome() { return <Workspace />; }
