import type { Metadata } from "next";
import { AccountProvider } from "@/lib/account/session";
import "../demo/demo.css";
import "@/components/account/account.css";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <div className="ndini-demo"><AccountProvider>{children}</AccountProvider></div>;
}
