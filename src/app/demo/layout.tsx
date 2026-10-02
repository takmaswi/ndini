import type { Metadata } from "next";
import { DemoProvider } from "@/components/demo/provider";
import "./demo.css";
import "@/components/account/account.css";

export const metadata: Metadata = { title: "Explore Ndini", robots: {index:false,follow:false} };
export default function DemoLayout({children}:{children:React.ReactNode}) {
  return <div className="ndini-demo"><DemoProvider>{children}</DemoProvider></div>;
}
